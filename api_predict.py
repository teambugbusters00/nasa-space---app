# api_predict.py
from fastapi import FastAPI, File, UploadFile, WebSocket, WebSocketDisconnect, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
import uvicorn
import os
import hashlib
import numpy as np
import io
import pandas as pd
import json
import asyncio
from datetime import datetime

# Optional torch import for deployment
try:
    import torch
    from models import FullModel
    TORCH_AVAILABLE = True
except ImportError:
    print("Warning: PyTorch not available. AI model functionality will be disabled.")
    TORCH_AVAILABLE = False
    torch = None
    FullModel = None

app = FastAPI()

# Add CORS middleware to allow browser requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production - update with your domain
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)



# Serve React app for any non-API routes (fallback for SPA)
@app.middleware("http")
async def serve_react_app_middleware(request, call_next):
    response = await call_next(request)
    if response.status_code == 404:
        if not request.url.path.startswith("/api") and not request.url.path.startswith("/ws"):
            try:
                return FileResponse("build/index.html")
            except:
                pass  # Continue to next handler
    return response
MODEL_PATH = 'nasa_model.pth'
SEQ_LEN    = 201
N_FEATURES = 18          # must match models.py N_CATALOG_FEATURES
START_TIME = datetime.utcnow()

# Initialize model with error handling for deployment
model  = None
device = None

if TORCH_AVAILABLE:
    try:
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        if os.path.exists(MODEL_PATH):
            model = FullModel(seq_len=SEQ_LEN, n_tab_features=N_FEATURES, catalog_only=True)
            model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
            model.to(device)
            model.eval()
            print("Model loaded successfully")
        else:
            print(f"Warning: Model file {MODEL_PATH} not found. Running in demo mode.")
    except Exception as e:
        print(f"Error loading model: {e}")
        model = None
else:
    print("PyTorch not available — running in demo mode without AI predictions")

@app.get("/api/health")
async def health_check():
    """Health-check endpoint for monitoring."""
    uptime = (datetime.utcnow() - START_TIME).total_seconds()
    return {
        "status":       "ok",
        "uptime_s":     round(uptime, 1),
        "torch":        TORCH_AVAILABLE,
        "model_loaded": model is not None,
        "features":     N_FEATURES,
        "mode":         "ai" if model is not None else "demo",
        "timestamp":    datetime.utcnow().isoformat()
    }

@app.get("/api/stats")
async def get_stats():
    """Statistics endpoint for the frontend dashboard."""
    return {
        "confirmed_exoplanets": 5640,
        "candidates_analyzed":  9564,
        "false_positives":      5174,
        "model_accuracy":       "~91% ROC-AUC",
        "feature_count":        N_FEATURES,
        "data_source":          "NASA Exoplanet Archive (KOI)",
        "model_version":        "v2 (Residual MLP + Log-transforms)"
    }

@app.get("/")
async def serve_react_app():
    """Serve the React application"""
    try:
        return FileResponse("build/index.html")
    except:
        # Fallback if build/index.html doesn't exist
        return HTMLResponse(content="""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Exoplanet AI Detection Dashboard</title>
            <style>
                body {
                    margin: 0;
                    padding: 0;
                    font-family: 'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
                }
                #root {
                    min-height: 100vh;
                }
                .loading {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    background: linear-gradient(135deg, #0D1117 0%, #161B22 100%);
                    color: #30B4C2;
                    font-size: 1.2rem;
                }
                .spinner {
                    width: 40px;
                    height: 40px;
                    border: 4px solid rgba(48, 180, 194, 0.2);
                    border-left: 4px solid #30B4C2;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                    margin-right: 16px;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        </head>
        <body>
            <div id="root">
                <div class="loading">
                    <div class="spinner"></div>
                    <span>Loading Exoplanet Dashboard...</span>
                </div>
            </div>
            <script type="module" src="/static/js/main.d1f61808.js"></script>
        </body>
        </html>
        """)

@app.post("/predict_csv")
async def predict_csv(file: UploadFile = File(...)):
    print(f"Received file: {file.filename}, size: {file.size}, content_type: {file.content_type}")

    try:
        content = await file.read()
        print(f"Read {len(content)} bytes from file")

        # Universal CSV parsing with intelligent column detection
        df = None

        # Try multiple parsing strategies
        parsing_strategies = [
            # Strategy 1: Default pandas reading
            lambda: pd.read_csv(io.BytesIO(content)),

            # Strategy 2: With flexible options
            lambda: pd.read_csv(
                io.BytesIO(content),
                sep=',',
                quotechar='"',
                quoting=0,  # QUOTE_MINIMAL
                escapechar='\\',
                on_bad_lines='skip',
                low_memory=False
            ),

            # Strategy 3: Try different separators
            lambda: pd.read_csv(
                io.BytesIO(content),
                sep=None,
                engine='python',
                quoting=3,  # QUOTE_NONE
                on_bad_lines='skip'
            ),

            # Strategy 4: Manual parsing for severely malformed files
            lambda: _manual_csv_parse(content)
        ]

        for i, strategy in enumerate(parsing_strategies):
            try:
                df = strategy()
                print(f"Successfully parsed CSV using strategy {i+1}")
                break
            except Exception as e:
                print(f"Strategy {i+1} failed: {str(e)}")
                continue

        if df is None:
            return JSONResponse(status_code=400, content={"error": "Could not parse CSV file with any strategy"})

        # Clean the dataframe
        df = _clean_dataframe(df)

        if df is None:
            return JSONResponse(status_code=400, content={"error": "Failed to parse CSV file"})

        # Handle various CSV formats with intelligent column detection
        print(f"Detected columns: {list(df.columns)}")

        # Set default ID if not available
        if 'kepid' not in df.columns:
            df['kepid'] = [f"candidate_{i}" for i in range(len(df))]

        # Ensure we have the required columns for prediction
        required_cols = ['koi_period', 'koi_time0bk']
        missing_required = [col for col in required_cols if col not in df.columns]

        if missing_required:
            return JSONResponse(status_code=400, content={"error": f"Missing required columns for prediction: {missing_required}. Available columns: {list(df.columns)}"})

        # Check if model is loaded. If not, fallback to improved simulated predictions for demo mode.
        if model is None or not TORCH_AVAILABLE:
            print("Warning: AI model not available. Generating demo predictions.")
            rng = np.random.default_rng(seed=42)
            outputs = []
            for idx, row in df.iterrows():
                kepid    = str(row.get('kepid', f'candidate_{idx}'))
                # deterministic base + small random variation per id
                seed_val = int(hashlib.md5(kepid.encode()).hexdigest(), 16) % 10000
                base_prob = 0.08 + (seed_val / 10000.0) * 0.84
                # add tiny gaussian jitter so chart looks realistic
                prob = float(np.clip(base_prob + rng.normal(0, 0.04), 0.01, 0.99))
                confidence = float(abs(prob - 0.5) * 2)
                outputs.append({
                    'id':           kepid,
                    'prob_planet':  round(prob, 4),
                    'confidence':   round(confidence, 4),
                    'simulated':    True
                })
            return {'predictions': outputs, 'mode': 'demo'}

        print(f"Processing {len(df)} candidates for prediction")

        outputs = []

        for idx, row in df.iterrows():
            try:
                features = extract_catalog_features(row)
                x = torch.tensor(features[np.newaxis, :], dtype=torch.float32).to(device)

                with torch.no_grad():
                    prob_planet, confidence = model.predict_proba(x)
                    prob  = float(prob_planet.cpu().item())
                    conf  = float(confidence.cpu().item())

                outputs.append({
                    'id':          str(row.get('kepid', f'candidate_{idx}')),
                    'prob_planet': round(prob, 4),
                    'confidence':  round(conf, 4)
                })

            except Exception as e:
                print(f"Error processing row {idx}: {str(e)}")
                outputs.append({
                    'id':   str(row.get('kepid', f'candidate_{idx}')),
                    'error': str(e)
                })

        return {'predictions': outputs, 'mode': 'ai'}

    except Exception as e:
        print(f"File reading error: {e}")
        return JSONResponse(status_code=400, content={"error": f"Could not read file: {str(e)}"})

# WebSocket connection manager for real-time updates
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Receive data from client
            data = await websocket.receive_text()

            # Parse the received data
            try:
                json_data = json.loads(data)
                candidate_data = json_data.get('candidate', {})

                # Check if model is loaded. If not, generate improved demo prediction.
                if model is None or not TORCH_AVAILABLE:
                    kepid    = str(candidate_data.get('id', 'unknown'))
                    seed_val = int(hashlib.md5(kepid.encode()).hexdigest(), 16) % 10000
                    prob     = float(np.clip(0.08 + (seed_val / 10000.0) * 0.84, 0.01, 0.99))
                    confidence = float(abs(prob - 0.5) * 2)
                    result = {
                        'id':          kepid,
                        'prob_planet': round(prob, 4),
                        'confidence':  round(confidence, 4),
                        'status':      'success',
                        'simulated':   True
                    }
                    await manager.send_personal_message(json.dumps(result), websocket)
                    continue

                # Extract features for prediction
                features = extract_websocket_features(candidate_data)

                x = torch.tensor(features[np.newaxis, :], dtype=torch.float32).to(device)
                with torch.no_grad():
                    prob_planet, confidence = model.predict_proba(x)
                    prob = float(prob_planet.cpu().item())
                    conf = float(confidence.cpu().item())

                result = {
                    'id':          candidate_data.get('id', 'unknown'),
                    'prob_planet': round(prob, 4),
                    'confidence':  round(conf, 4),
                    'status':      'success'
                }

                await manager.send_personal_message(json.dumps(result), websocket)

            except Exception as e:
                error_result = {
                    'status': 'error',
                    'message': str(e)
                }
                await manager.send_personal_message(json.dumps(error_result), websocket)

    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    """Streaming endpoint for continuous data"""
    await manager.connect(websocket)
    try:
        while True:
            # Receive streaming data
            data = await websocket.receive_text()

            # Process streaming data (could be light curve points, etc.)
            try:
                json_data = json.loads(data)

                if json_data.get('type') == 'light_curve_point':
                    # Handle streaming light curve data
                    point = json_data.get('point', {})
                    result = {
                        'type': 'light_curve_update',
                        'point': point,
                        'status': 'received'
                    }
                    await manager.send_personal_message(json.dumps(result), websocket)

                elif json_data.get('type') == 'batch_candidates':
                    # Handle batch of candidates for real-time processing
                    candidates = json_data.get('candidates', [])

                    results = []
                    for candidate in candidates:
                        # Check if model is loaded. If not, generate simulated prediction.
                        if model is None or not TORCH_AVAILABLE:
                            kepid    = str(candidate.get('id', 'unknown'))
                            seed_val = int(hashlib.md5(kepid.encode()).hexdigest(), 16) % 10000
                            prob     = float(np.clip(0.08 + (seed_val / 10000.0) * 0.84, 0.01, 0.99))
                            results.append({
                                'id':          kepid,
                                'prob_planet': round(prob, 4),
                                'confidence':  round(abs(prob - 0.5) * 2, 4),
                                'simulated':   True
                            })
                            continue

                        features = extract_websocket_features(candidate)
                        x = torch.tensor(features[np.newaxis, :], dtype=torch.float32).to(device)

                        with torch.no_grad():
                            prob_planet, confidence = model.predict_proba(x)
                            prob = float(prob_planet.cpu().item())
                            conf = float(confidence.cpu().item())

                        results.append({
                            'id':          candidate.get('id', 'unknown'),
                            'prob_planet': round(prob, 4),
                            'confidence':  round(conf, 4)
                        })

                    # Send all results at once
                    response = {
                        'type': 'batch_results',
                        'predictions': results,
                        'count': len(results)
                    }

                    await manager.send_personal_message(json.dumps(response), websocket)

            except Exception as e:
                error_result = {
                    'type': 'error',
                    'message': str(e)
                }
                await manager.send_personal_message(json.dumps(error_result), websocket)

    except WebSocketDisconnect:
        manager.disconnect(websocket)

def extract_websocket_features(candidate_data):
    """Extract 18 engineered features from WebSocket payload (matches extract_catalog_features)."""
    def safe(key, default):
        v = candidate_data.get(key, default)
        return float(v) if v is not None else float(default)

    period   = max(safe('koi_period', 2.5),   1e-6)
    impact   = safe('koi_impact', 0.0)
    duration = max(safe('koi_duration', 3.0), 1e-6)
    depth    = max(safe('koi_depth', 100.0),  1e-6)
    prad     = max(safe('koi_prad', 2.0),     1e-6)
    teq      = max(safe('koi_teq', 600.0),    1.0)
    insol    = max(safe('koi_insol', 1.0),    1e-6)
    slogg    = safe('koi_slogg', 4.4)
    srad     = max(safe('koi_srad', 1.0),     1e-6)
    steff    = max(safe('koi_steff', 5700.0), 1.0)
    smass    = max(safe('koi_smass', 1.0),    1e-6)
    sage     = max(safe('koi_sage', 4.0),     1e-6)

    features = [
        impact,
        slogg,
        np.log1p(period),
        np.log1p(duration),
        np.log1p(depth),
        np.log1p(prad),
        np.log1p(insol),
        np.log1p(smass),
        np.log1p(sage),
        np.log1p(srad),
        np.log1p(teq),
        np.log1p(steff),
        prad / srad,
        teq / steff,
        duration / period,
        np.log1p(depth) / np.log1p(prad),
        np.log1p(insol) / np.log1p(teq),
        smass / srad,
    ]
    return np.array(features, dtype=np.float32)

def extract_catalog_features(row):
    """
    Extract 18 engineered features from NASA KOI catalog row.
    v2: Log-transforms for skewed distributions + derived physical ratios.
    """
    def safe_get(key, default):
        v = row.get(key, default) if hasattr(row, 'get') else getattr(row, key, default)
        try:
            f = float(v)
            return f if not np.isnan(f) else float(default)
        except (TypeError, ValueError):
            return float(default)

    period   = max(safe_get('koi_period',  2.5),   1e-6)
    impact   = safe_get('koi_impact',  0.0)
    duration = max(safe_get('koi_duration', 3.0),  1e-6)
    depth    = max(safe_get('koi_depth',  100.0),  1e-6)
    prad     = max(safe_get('koi_prad',    1.0),   1e-6)
    teq      = max(safe_get('koi_teq',   300.0),   1.0)
    insol    = max(safe_get('koi_insol',   1.0),   1e-6)
    slogg    = safe_get('koi_slogg',  4.5)
    srad     = max(safe_get('koi_srad',    1.0),   1e-6)
    steff    = max(safe_get('koi_steff', 5500.0),  1.0)
    smass    = max(safe_get('koi_smass',   1.0),   1e-6)
    sage     = max(safe_get('koi_sage',    4.5),   1e-6)

    features = [
        impact,
        slogg,
        np.log1p(period),
        np.log1p(duration),
        np.log1p(depth),
        np.log1p(prad),
        np.log1p(insol),
        np.log1p(smass),
        np.log1p(sage),
        np.log1p(srad),
        np.log1p(teq),
        np.log1p(steff),
        prad / srad,
        teq / steff,
        duration / period,
        np.log1p(depth) / np.log1p(prad),
        np.log1p(insol) / np.log1p(teq),
        smass / srad,
    ]
    return np.array(features, dtype=np.float32)

def _manual_csv_parse(content):
    """Manually parse severely malformed CSV files"""
    content_str = content.decode('utf-8', errors='ignore')
    lines = content_str.split('\n')

    # Filter out empty lines and problematic lines
    valid_lines = []
    for line in lines:
        line = line.strip()
        if line and len(line.split(',')) >= 3:  # At least 3 columns
            valid_lines.append(line)

    if not valid_lines:
        raise ValueError("No valid CSV data found")

    # Try to detect header
    header = valid_lines[0]
    data_lines = valid_lines[1:]

    # Create temporary file for pandas
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
        f.write(header + '\n')
        for line in data_lines[:100]:  # Limit to first 100 rows for safety
            f.write(line + '\n')
        temp_file = f.name

    try:
        df = pd.read_csv(temp_file)
        return df
    finally:
        os.unlink(temp_file)

def _clean_dataframe(df):
    """Clean and standardize dataframe columns"""
    if df is None or df.empty:
        raise ValueError("Empty dataframe")

    # Remove completely empty columns
    df = df.dropna(axis=1, how='all')

    # Remove completely empty rows
    df = df.dropna(axis=0, how='all')

    # Standardize column names (case-insensitive matching)
    column_mapping = {}
    for col in df.columns:
        col_lower = str(col).lower().strip()
        if 'kepid' in col_lower or 'id' in col_lower:
            column_mapping[col] = 'kepid'
        elif 'period' in col_lower or 'koi_period' in col_lower:
            column_mapping[col] = 'koi_period'
        elif 'time' in col_lower and '0' in col_lower:
            column_mapping[col] = 'koi_time0bk'
        elif 'depth' in col_lower:
            column_mapping[col] = 'koi_depth'
        elif 'duration' in col_lower:
            column_mapping[col] = 'koi_duration'
        elif 'prad' in col_lower or 'radius' in col_lower:
            column_mapping[col] = 'koi_prad'
        elif 'teq' in col_lower or 'temp' in col_lower:
            column_mapping[col] = 'koi_teq'
        elif 'insol' in col_lower:
            column_mapping[col] = 'koi_insol'
        elif 'slogg' in col_lower or 'logg' in col_lower:
            column_mapping[col] = 'koi_slogg'
        elif 'srad' in col_lower:
            column_mapping[col] = 'koi_srad'
        elif 'steff' in col_lower or 'teff' in col_lower:
            column_mapping[col] = 'koi_steff'
        elif 'smass' in col_lower:
            column_mapping[col] = 'koi_smass'
        elif 'sage' in col_lower or 'age' in col_lower:
            column_mapping[col] = 'koi_sage'

    # Rename columns
    df = df.rename(columns=column_mapping)

    # Ensure we have the minimum required columns
    required_cols = ['koi_period', 'koi_time0bk']
    missing_cols = [col for col in required_cols if col not in df.columns]

    if missing_cols:
        print(f"Warning: Missing required columns: {missing_cols}")
        # Try to infer from available data
        if len(df.columns) >= 2:
            # Use first column as ID, second as period, third as time
            cols = df.columns.tolist()
            if 'kepid' not in df.columns and len(cols) > 0:
                df['kepid'] = df[cols[0]]
            if 'koi_period' not in df.columns and len(cols) > 1:
                df['koi_period'] = pd.to_numeric(df[cols[1]], errors='coerce')
            if 'koi_time0bk' not in df.columns and len(cols) > 2:
                df['koi_time0bk'] = pd.to_numeric(df[cols[2]], errors='coerce')

    # Fill missing columns with defaults
    default_values = {
        'koi_depth': 100,
        'koi_duration': 3.0,
        'koi_prad': 2.0,
        'koi_teq': 600,
        'koi_insol': 1.0,
        'koi_slogg': 4.4,
        'koi_srad': 1.0,
        'koi_steff': 5700,
        'koi_smass': 1.0,
        'koi_sage': 4.0
    }

    for col, default_val in default_values.items():
        if col not in df.columns:
            df[col] = default_val

    # Convert data types
    numeric_columns = ['koi_period', 'koi_time0bk', 'koi_depth', 'koi_duration',
                      'koi_prad', 'koi_teq', 'koi_insol', 'koi_slogg',
                      'koi_srad', 'koi_steff', 'koi_smass', 'koi_sage']

    for col in numeric_columns:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')

    # Remove rows with invalid critical values
    if 'koi_period' in df.columns:
        df = df[df['koi_period'] > 0]

    if 'koi_time0bk' in df.columns:
        df = df[df['koi_time0bk'] > 0]

    # Limit to reasonable number of rows for processing
    if len(df) > 1000:
        print(f"Limiting processing to first 1000 rows out of {len(df)}")
        df = df.head(1000)

    return df

# Load .env file variables manually
if os.path.exists(".env"):
    with open(".env") as f:
        for line in f:
            if "=" in line and not line.strip().startswith("#"):
                key, val = line.strip().split("=", 1)
                os.environ[key.strip()] = val.strip()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if GROQ_API_KEY:
    os.environ["GROQ_API_KEY"] = GROQ_API_KEY

@app.post("/api/chat")
async def chat_endpoint(payload: dict = Body(...)):
    message = payload.get("message", "")
    history = payload.get("history", [])
    try:
        from langchain_groq import ChatGroq
        from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
        
        messages = [
            SystemMessage(content="You are NOVA, a highly intelligent and friendly AI space co-pilot. Answer all user queries naturally in standard human conversational language, no matter what the topic is. Keep your responses engaging, helpful, and concise (under 3 sentences), while maintaining a subtle space theme/identity.")
        ]
        for m in history:
            role = m.get("role") or m.get("f")
            role_map = {"user": "user", "assistant": "assistant", "nova": "assistant"}
            mapped_role = role_map.get(role, "user")
            content = m.get("content") or m.get("t") or ""
            if mapped_role == "user":
                messages.append(HumanMessage(content=content))
            else:
                messages.append(AIMessage(content=content))
        
        messages.append(HumanMessage(content=message))
        
        model_name = "meta-llama/llama-4-scout-17b-16e-instruct"
        try:
            chat = ChatGroq(model=model_name, temperature=0.7)
            response = chat.invoke(messages)
            return {"response": response.content}
        except Exception as e:
            print(f"Failed with llama-4-scout, trying fallback: {e}")
            chat = ChatGroq(model="llama-3.1-8b-instant", temperature=0.7)
            response = chat.invoke(messages)
            return {"response": response.content}
    except Exception as e:
        print(f"Chat error: {e}")
        return {"response": "System connection offline. However, my secondary telemetry indicates standard exoplanetary alignment."}

# Mount static files for React build (for single-service deployment)
if os.path.exists("build"):
    app.mount("/static", StaticFiles(directory="build/static"), name="static")
    app.mount("/", StaticFiles(directory="build", html=True), name="react")

if __name__ == '__main__':
    # Get port from environment variable (for Render deployment) or use default
    port = int(os.getenv('PORT', 8000))
    uvicorn.run(app, host='0.0.0.0', port=port)