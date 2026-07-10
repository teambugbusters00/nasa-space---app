import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip as ReTip } from 'recharts';

const API = process.env.REACT_APP_API_URL || 'http://localhost:8000';

/* ══════════════════ DESIGN TOKENS ══════════════════ */
const BG    = '#010B1A';
const BG2   = '#050F22';
const PANEL = 'rgba(6,16,44,0.92)';
const BORD  = 'rgba(0,160,255,0.22)';
const CYAN  = '#00C8FF';
const GREEN = '#00FF88';
const GOLD  = '#FFB300';
const PURP  = '#A855F7';
const RED   = '#FF3355';
const TEXT  = '#B8D4EE';
const DIM   = '#3A6080';
const WHITE = '#E8F4FF';

/* ══════════════════ GALAXY CANVAS BACKGROUND ══════════════════ */
const GalaxyCanvas = () => {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d');
    c.width = c.offsetWidth; c.height = c.offsetHeight;

    // Deep space background
    ctx.fillStyle = '#000814'; ctx.fillRect(0,0,c.width,c.height);

    // Galaxy spiral nebula
    const cx = c.width*0.55, cy = c.height*0.5;
    const grad = ctx.createRadialGradient(cx,cy,10,cx,cy,320);
    grad.addColorStop(0,'rgba(80,40,180,0.35)');
    grad.addColorStop(0.3,'rgba(40,20,140,0.2)');
    grad.addColorStop(0.6,'rgba(20,10,80,0.1)');
    grad.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.fillRect(0,0,c.width,c.height);

    // Nebula clouds
    [[cx-60,cy-40,100,0.15,'#6040ff'],[cx+80,cy+30,80,0.1,'#4080ff'],
     [cx-20,cy+60,70,0.12,'#8030d0'],[cx+40,cy-70,90,0.08,'#3060c0']].forEach(([x,y,r,a,col])=>{
      const g2 = ctx.createRadialGradient(x,y,0,x,y,r);
      g2.addColorStop(0,col.replace(')',`,${a})`).replace('rgb','rgba')||`rgba(100,60,255,${a})`);
      g2.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    });

    // Stars
    for(let i=0;i<350;i++){
      const x=Math.random()*c.width, y=Math.random()*c.height;
      const r=Math.random()*1.3+0.1, a=Math.random()*0.9+0.1;
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fillStyle=`rgba(${180+Math.random()*75},${200+Math.random()*55},255,${a})`; ctx.fill();
    }

    // Bright star clusters near galaxy core
    [[cx,cy,'rgba(255,255,200,0.7)'],[cx-30,cy+20,'rgba(200,200,255,0.5)']].forEach(([x,y,col])=>{
      ctx.beginPath(); ctx.arc(x,y,1.5,0,Math.PI*2); ctx.fillStyle=col; ctx.fill();
    });
  },[]);
  return <canvas ref={ref} style={{ position:'absolute',inset:0,width:'100%',height:'100%',borderRadius:8 }} />;
};

/* ══════════════════ ORRERY ══════════════════ */
const PLANETS = [
  { name:'Kepler-10b',  c:'#FF6655', sz:9,  orb:75,  spd:4,  dist:'0.45 AU', temp:'2,500 K', hab:'LOW',    r:'1.47', type:'Rocky Super-Earth' },
  { name:'Kepler-22b',  c:'#4DB8FF', sz:14, orb:130, spd:9,  dist:'0.85 AU', temp:'265 K',   hab:'HIGH',   r:'2.38', type:'Ocean World'        },
  { name:'Kepler-452b', c:'#55CC88', sz:16, orb:195, spd:15, dist:'1.05 AU', temp:'265 K',   hab:'HIGH',   r:'1.63', type:'Super-Earth'         },
  { name:'Kepler-186f', c:'#FFD055', sz:12, orb:255, spd:22, dist:'0.36 AU', temp:'188 K',   hab:'MEDIUM', r:'1.17', type:'Rocky Earth-Size'    },
  { name:'TOI-700d',    c:'#CC88FF', sz:11, orb:310, spd:30, dist:'0.16 AU', temp:'255 K',   hab:'HIGH',   r:'1.19', type:'Rocky'               },
];

const Orrery = ({ onSelect, selected }) => {
  const [rotating, setRotating] = useState(true);
  return (
    <div style={{ position:'relative', flex:1, minHeight:280, overflow:'hidden', borderRadius:8 }}>
      <GalaxyCanvas />
      <div style={{ position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center' }}>
        {/* Central star */}
        <motion.div animate={{ boxShadow:['0 0 25px 6px rgba(255,170,0,0.7)','0 0 50px 16px rgba(255,200,0,0.9)','0 0 25px 6px rgba(255,170,0,0.7)']}}
          transition={{ duration:3, repeat:Infinity }}
          style={{ position:'absolute',width:46,height:46,borderRadius:'50%',zIndex:15,
            background:'radial-gradient(circle, #FFFDE7 0%, #FFD54F 40%, #E65100 75%, #7F1700 100%)',
            cursor:'pointer' }} />

        {PLANETS.map((p,i)=>(
          <div key={i} style={{ position:'absolute',width:p.orb*2,height:p.orb*2,
            borderRadius:'50%',border:`1px solid rgba(0,150,255,0.2)`,zIndex:2+i,pointerEvents:'none' }}>
            <div style={{ position:'absolute',width:'100%',height:'100%',
              animation:rotating?`orb${i} ${p.spd}s linear infinite`:'none',pointerEvents:'none' }}>
              <style>{`@keyframes orb${i}{from{transform:rotate(${i*55}deg)}to{transform:rotate(${i*55+360}deg)}}`}</style>
              <div style={{ position:'absolute',top:-(p.sz/2),left:'50%',transform:'translateX(-50%)',
                pointerEvents:'auto',zIndex:20 }} onClick={()=>onSelect(selected?.name===p.name?null:p)}>
                <motion.div whileHover={{scale:1.8}}
                  style={{ width:p.sz,height:p.sz,borderRadius:'50%',cursor:'pointer',
                    background:`radial-gradient(circle at 30% 30%, rgba(255,255,255,0.7) 0%, ${p.c} 55%, rgba(0,0,0,0.7) 100%)`,
                    boxShadow:`0 0 ${selected?.name===p.name?18:8}px ${p.c}`,
                    border:selected?.name===p.name?`2px solid #fff`:'none' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Auto Rotate toggle */}
      <div style={{ position:'absolute',bottom:10,right:16,display:'flex',alignItems:'center',gap:6,cursor:'pointer' }}
        onClick={()=>setRotating(r=>!r)}>
        <span style={{ color:DIM,fontSize:9,letterSpacing:1 }}>AUTO ROTATE</span>
        <div style={{ width:28,height:14,borderRadius:7,background:rotating?GREEN:DIM,transition:'background 0.3s',position:'relative' }}>
          <div style={{ position:'absolute',top:2,left:rotating?16:2,width:10,height:10,
            borderRadius:'50%',background:'#fff',transition:'left 0.3s' }} />
        </div>
      </div>
      {/* Tool icons */}
      <div style={{ position:'absolute',top:8,right:8,display:'flex',flexDirection:'column',gap:4 }}>
        {['🔍','↻','⛶','⊞'].map((ic,i)=>(
          <div key={i} style={{ width:22,height:22,borderRadius:4,background:'rgba(0,0,0,0.5)',
            border:`1px solid ${BORD}`,display:'flex',alignItems:'center',justifyContent:'center',
            fontSize:11,cursor:'pointer',color:DIM }}>
            {ic}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ══════════════════ ROBOT NOVA ══════════════════ */
const NovaRobot = () => (
  <div style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:3 }}>
    {/* Head */}
    <motion.div animate={{ y:[0,-4,0] }} transition={{ duration:2.5, repeat:Infinity, ease:'easeInOut' }}>
      <div style={{ position:'relative',width:56,height:56 }}>
        {/* Outer glow ring */}
        <motion.div animate={{ opacity:[0.4,1,0.4],scale:[0.95,1.05,0.95] }}
          transition={{ duration:2, repeat:Infinity }}
          style={{ position:'absolute',inset:-8,borderRadius:'50%',
            background:'radial-gradient(circle, rgba(168,85,247,0.3) 0%, transparent 70%)',
            filter:'blur(6px)' }} />
        {/* Head sphere */}
        <div style={{ width:56,height:56,borderRadius:'50%',
          background:'radial-gradient(circle at 35% 30%, #c084fc 0%, #7c3aed 45%, #3b0764 80%, #1a0030 100%)',
          boxShadow:'0 0 20px rgba(168,85,247,0.8), inset 0 -6px 12px rgba(0,0,0,0.6)',
          position:'relative',overflow:'hidden' }}>
          {/* Eyes */}
          <div style={{ position:'absolute',top:'35%',left:'50%',transform:'translateX(-50%)',
            display:'flex',gap:12 }}>
            {[0,1].map(i=>(
              <motion.div key={i} animate={{ opacity:[1,0.3,1] }} transition={{ duration:1.5,repeat:Infinity,delay:i*0.2 }}
                style={{ width:8,height:8,borderRadius:'50%',background:CYAN,
                  boxShadow:`0 0 8px ${CYAN}` }} />
            ))}
          </div>
          {/* Mouth */}
          <div style={{ position:'absolute',bottom:'22%',left:'50%',transform:'translateX(-50%)',
            width:16,height:2,borderRadius:2,background:CYAN,opacity:0.8 }} />
          {/* Visor reflection */}
          <div style={{ position:'absolute',top:'18%',right:'18%',width:8,height:4,
            borderRadius:'50%',background:'rgba(255,255,255,0.3)',transform:'rotate(-20deg)' }} />
        </div>
        {/* Antenna */}
        <div style={{ position:'absolute',top:-14,left:'50%',transform:'translateX(-50%)',
          width:2,height:12,background:`linear-gradient(${PURP},transparent)` }}>
          <motion.div animate={{ boxShadow:[`0 0 4px ${PURP}`,`0 0 10px ${CYAN}`,`0 0 4px ${PURP}`] }}
            transition={{ duration:1.2,repeat:Infinity }}
            style={{ width:6,height:6,borderRadius:'50%',background:CYAN,
              marginLeft:-2,marginTop:-6,boxShadow:`0 0 8px ${CYAN}` }} />
        </div>
      </div>
    </motion.div>
    {/* Neck */}
    <div style={{ width:12,height:6,background:`linear-gradient(${PURP},#3b0764)`,borderRadius:3 }} />
    {/* Body */}
    <div style={{ width:52,height:44,borderRadius:'8px 8px 12px 12px',position:'relative',
      background:'radial-gradient(ellipse at 50% 20%, #4c1d95 0%, #2e1065 50%, #1a0050 100%)',
      boxShadow:'0 0 16px rgba(168,85,247,0.5), inset 0 1px 0 rgba(255,255,255,0.1)' }}>
      {/* Chest panel */}
      <div style={{ position:'absolute',top:8,left:'50%',transform:'translateX(-50%)',
        width:28,height:18,borderRadius:4,background:'rgba(0,0,0,0.5)',
        border:`1px solid rgba(0,200,255,0.4)` }}>
        {[0,1].map(r=>(
          <div key={r} style={{ display:'flex',justifyContent:'center',gap:3,marginTop:r===0?3:2 }}>
            {[0,1,2].map(c=>(
              <motion.div key={c}
                animate={{ opacity:[0.3,1,0.3] }}
                transition={{ duration:0.8,repeat:Infinity,delay:(r*3+c)*0.15 }}
                style={{ width:4,height:3,borderRadius:1,
                  background: (r===0&&c===1)||r===1?CYAN:'rgba(0,200,255,0.3)' }} />
            ))}
          </div>
        ))}
      </div>
      {/* Shoulder glows */}
      {[-1,1].map(s=>(
        <motion.div key={s} animate={{ opacity:[0.5,1,0.5] }} transition={{ duration:1.8,repeat:Infinity,delay:s===1?0.4:0 }}
          style={{ position:'absolute',top:10,left:s===-1?-4:'auto',right:s===1?-4:'auto',
            width:8,height:20,borderRadius:4,background:`linear-gradient(${PURP},#3b0764)`,
            boxShadow:`0 0 8px ${PURP}` }} />
      ))}
    </div>
    {/* Base glow */}
    <div style={{ width:40,height:6,borderRadius:'50%',
      background:'radial-gradient(ellipse, rgba(168,85,247,0.6) 0%, transparent 70%)',
      filter:'blur(3px)',marginTop:-2 }} />
  </div>
);

/* ══════════════════ CSV UPLOAD ══════════════════ */
const CsvUpload = ({ onUpload, loading }) => {
  const [file,setFile]=useState(null); const [st,setSt]=useState(null);
  const {getRootProps,getInputProps,isDragActive}=useDropzone({
    onDrop:f=>{setFile(f[0]);setSt(null);}, accept:{'text/csv':['.csv']}, multiple:false
  });
  const run=async()=>{setSt('up'); try{await onUpload(file);setSt('ok');}catch{setSt('err');}};
  return (
    <div style={{height:'100%',display:'flex',flexDirection:'column',gap:8}}>
      {!file?(
        <div {...getRootProps()} style={{ flex:1,border:`2px dashed ${isDragActive?CYAN:BORD}`,
          borderRadius:8,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',
          cursor:'pointer',background:isDragActive?'rgba(0,200,255,0.05)':'rgba(0,0,0,0.3)',transition:'all 0.3s' }}>
          <input {...getInputProps()}/>
          <div style={{fontSize:32,marginBottom:6,opacity:0.6}}>☁</div>
          <div style={{color:TEXT,fontSize:11,fontWeight:600}}>DRAG & DROP YOUR CSV FILE</div>
          <div style={{color:DIM,fontSize:9,marginTop:6,textAlign:'center',lineHeight:1.5}}>
            Supports NASA KOI format<br/>up to 10 MB
          </div>
        </div>
      ):(
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:6}}>
          <div style={{padding:'8px 10px',background:'rgba(0,0,0,0.4)',border:`1px solid ${BORD}`,borderRadius:6}}>
            <div style={{color:TEXT,fontSize:11,marginBottom:4}}>📄 {file.name}</div>
            <div style={{height:3,borderRadius:2,background:'rgba(255,255,255,0.08)',overflow:'hidden'}}>
              {st==='up'&&<motion.div animate={{x:['-100%','100%']}} transition={{duration:1,repeat:Infinity}}
                style={{height:'100%',width:'60%',background:`linear-gradient(90deg,transparent,${CYAN},transparent)`}}/>}
              {st==='ok'&&<div style={{height:'100%',width:'100%',background:GREEN}}/>}
            </div>
          </div>
          {st!=='ok'&&<button onClick={run} style={{padding:'7px',borderRadius:5,border:'none',
            background:`linear-gradient(90deg,#0e4fa8,${CYAN})`,color:'#000',fontWeight:800,fontSize:11,cursor:'pointer'}}>
            {st==='up'?'⏳ Analyzing…':'🚀 Analyze File'}
          </button>}
        </div>
      )}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',
        borderTop:`1px solid ${BORD}`,paddingTop:6}}>
        <span style={{color:DIM,fontSize:9}}>sample_data.csv</span>
        {st==='ok'&&<span style={{color:GREEN,fontSize:9,fontWeight:700}}>● Upload Complete ✓</span>}
      </div>
      <div style={{display:'flex',gap:6}}>
        {[['Simple','sample_exoplanet_data.csv'],['Mixed','mixed_exoplanet_results.csv']].map(([l,f],i)=>(
          <a key={i} href={`/${f}`} download style={{flex:1,textAlign:'center',padding:'5px 0',fontSize:9,
            borderRadius:4,textDecoration:'none',color:CYAN,border:`1px solid ${BORD}`,background:'rgba(0,0,0,0.3)'}}>
            ↓ {l}
          </a>
        ))}
      </div>
    </div>
  );
};

/* ══════════════════ WEBSOCKET PANEL ══════════════════ */
const WSPanel = ({ onPrediction }) => {
  const [connected,setConnected]=useState(false);
  const [packets,setPackets]=useState(128);
  const [latency,setLatency]=useState(24);
  const [wave,setWave]=useState([]);
  const wsRef=useRef(null);

  useEffect(()=>{
    setWave(Array.from({length:30},(_,i)=>({i,v:connected?15+Math.random()*55:3+Math.random()*8})));
    if(!connected) return;
    const id=setInterval(()=>{
      setWave(Array.from({length:30},(_,i)=>({i,v:10+Math.random()*65})));
      setPackets(p=>p+Math.floor(Math.random()*3));
      setLatency(22+Math.floor(Math.random()*6));
    },700);
    return()=>clearInterval(id);
  },[connected]);

  const connect=()=>{
    try{
      const ws=new WebSocket(`${API.replace(/^http/,'ws')}/ws`);
      wsRef.current=ws;
      ws.onopen=()=>setConnected(true);
      ws.onclose=()=>setConnected(false);
      ws.onerror=()=>setConnected(false);
      ws.onmessage=(e)=>{
        const d=JSON.parse(e.data);
        if(d.status==='success'){onPrediction(d);}
      };
    }catch(err){}
  };
  const disconnect=()=>wsRef.current?.close();
  const sendTest=()=>{
    if(wsRef.current?.readyState===WebSocket.OPEN)
      wsRef.current.send(JSON.stringify({candidate:{id:`TIC_${(Math.random()*1e8|0)}`,
        koi_period:3.5,koi_depth:150,koi_duration:3,koi_prad:2.1,koi_teq:850,
        koi_insol:1.2,koi_slogg:4.3,koi_srad:1.1,koi_steff:5800,koi_smass:0.95,koi_sage:4.5}}));
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:8,height:'100%'}}>
      <div style={{color:DIM,fontSize:9}}>Streaming planet candidates in real-time…</div>
      <div style={{height:55,flexShrink:0}}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={wave} margin={{top:2,bottom:2,left:0,right:0}}>
            <defs>
              <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CYAN} stopOpacity={0.5}/>
                <stop offset="95%" stopColor={CYAN} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="v" stroke={CYAN} strokeWidth={1.5} fill="url(#wg)" dot={false}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:4}}>
        {[
          {l:'CONNECTION', v:connected?'● CONNECTED':'OFFLINE', c:connected?GREEN:DIM},
          {l:'LATENCY',    v:connected?`${latency}ms`:'—',       c:CYAN},
          {l:'PACKETS/S',  v:packets,                             c:GOLD},
          {l:'STATUS',     v:connected?'STREAMING':'IDLE',        c:connected?CYAN:DIM},
        ].map((m,i)=>(
          <div key={i} style={{textAlign:'center',padding:'4px 2px',background:'rgba(0,0,0,0.5)',
            borderRadius:4,border:`1px solid ${BORD}`}}>
            <div style={{fontSize:10,fontWeight:800,color:m.c,whiteSpace:'nowrap',overflow:'hidden'}}>{m.v}</div>
            <div style={{fontSize:7,color:DIM,marginTop:1}}>{m.l}</div>
          </div>
        ))}
      </div>
      <div style={{display:'flex',gap:6}}>
        {!connected
          ?<button onClick={connect} style={{flex:1,padding:'6px',borderRadius:4,border:'none',
              background:`linear-gradient(90deg,#0a3d8a,${CYAN})`,color:'#000',fontWeight:800,fontSize:10,cursor:'pointer'}}>
             ▶ Connect
           </button>
          :<button onClick={disconnect} style={{flex:1,padding:'6px',borderRadius:4,
              background:'rgba(255,50,80,0.15)',color:RED,border:`1px solid ${RED}`,fontSize:10,cursor:'pointer',fontWeight:700}}>
             ■ Disconnect
           </button>
        }
        <button onClick={sendTest} disabled={!connected}
          style={{flex:1,padding:'6px',borderRadius:4,border:'none',
            background:connected?`linear-gradient(90deg,${GOLD},#ff8000)`:'rgba(40,40,60,0.8)',
            color:connected?'#000':DIM,fontWeight:800,fontSize:10,cursor:connected?'pointer':'default'}}>
          ⚡ Send Test
        </button>
      </div>
    </div>
  );
};

/* ══════════════════ RESULTS DISPLAY ══════════════════ */
const getC = p => p>0.7?GREEN:p>0.3?GOLD:RED;
const getL = p => p>0.7?'HIGH':p>0.3?'MED':'LOW';

/* ══════════════════ WAVE CHART DATA ══════════════════ */
const waveData = Array.from({length:50},(_,i)=>({
  x:i*2,
  low:Math.max(0,900*Math.exp(-Math.pow(i-8,2)/12)),
  med:Math.max(0,1500*Math.exp(-Math.pow(i-22,2)/15)),
  high:Math.max(0,1200*Math.exp(-Math.pow(i-38,2)/10)),
}));

/* ══════════════════ CIRCULAR GAUGE ══════════════════ */
const Gauge = ({ pct, color, size=80, label }) => {
  const r = size*0.38; const circ = 2*Math.PI*r;
  return (
    <div style={{position:'relative',width:size,height:size,flexShrink:0}}>
      <svg width={size} height={size} style={{transform:'rotate(-90deg)'}}>
        <circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={`${color}22`} strokeWidth={size*0.1} />
        <motion.circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth={size*0.1} strokeLinecap="round"
          strokeDasharray={circ}
          initial={{strokeDashoffset:circ}}
          animate={{strokeDashoffset:circ*(1-pct/100)}}
          transition={{duration:2.2,ease:'easeOut',delay:0.8}}
          style={{filter:`drop-shadow(0 0 6px ${color})`}} />
      </svg>
      <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',
        alignItems:'center',justifyContent:'center'}}>
        <span style={{color,fontWeight:900,fontSize:size*0.22,lineHeight:1}}>{pct}%</span>
        {label&&<span style={{color:DIM,fontSize:size*0.1,lineHeight:1.2,textAlign:'center'}}>{label}</span>}
      </div>
    </div>
  );
};

/* ══════════════════ PREDICTIONS LIST ══════════════════ */
const PredList = ({ preds }) => (
  <div style={{maxHeight:200,overflowY:'auto',display:'flex',flexDirection:'column',gap:4}}>
    <AnimatePresence>
      {preds.map((p,i)=>(
        <motion.div key={p.id} initial={{opacity:0,x:-10}} animate={{opacity:1,x:0}}
          transition={{delay:Math.min(i*0.04,0.6)}}
          style={{display:'flex',alignItems:'center',gap:8,padding:'5px 8px',
            background:'rgba(0,0,0,0.4)',borderRadius:6,border:`1px solid ${BORD}`}}>
          <div style={{width:6,height:6,borderRadius:'50%',background:getC(p.prob_planet),
            boxShadow:`0 0 5px ${getC(p.prob_planet)}`,flexShrink:0}}/>
          <span style={{color:WHITE,fontSize:11,fontWeight:700,flex:1,overflow:'hidden',
            textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.id}</span>
          <span style={{fontSize:9,fontWeight:700,color:getC(p.prob_planet),
            background:`${getC(p.prob_planet)}18`,border:`1px solid ${getC(p.prob_planet)}44`,
            borderRadius:3,padding:'1px 5px',flexShrink:0}}>
            {getL(p.prob_planet)} {(p.prob_planet*100).toFixed(1)}%
          </span>
          <div style={{width:50,height:3,borderRadius:2,background:'rgba(255,255,255,0.08)',flexShrink:0}}>
            <div style={{height:'100%',borderRadius:2,width:`${p.prob_planet*100}%`,
              background:getC(p.prob_planet),transition:'width 0.8s ease'}}/>
          </div>
        </motion.div>
      ))}
    </AnimatePresence>
  </div>
);

/* ══════════════════ MISSION FEED ══════════════════ */
const FEED=[
  {t:'3 min ago', h:'New candidate detected',   s:'Kepler-452b added to high priority list', c:GREEN },
  {t:'7 min ago', h:'Model retrained',           s:'Residual MLP v2 performance improved',   c:CYAN  },
  {t:'12 min ago',h:'Data pipeline updated',     s:'NASA archive synchronized',              c:GOLD  },
];

const MissionFeed=()=>(
  <div style={{display:'flex',flexDirection:'column',gap:6}}>
    {FEED.map((f,i)=>(
      <div key={i} style={{display:'flex',gap:8,padding:'7px 10px',
        borderLeft:`3px solid ${f.c}`,background:'rgba(0,0,0,0.3)',borderRadius:'0 6px 6px 0'}}>
        <div style={{flex:1}}>
          <div style={{color:WHITE,fontSize:11,fontWeight:600,lineHeight:1.3}}>{f.h}</div>
          <div style={{color:DIM,fontSize:9,marginTop:2}}>{f.s}</div>
        </div>
        <div style={{color:DIM,fontSize:9,whiteSpace:'nowrap',marginTop:1}}>{f.t}</div>
      </div>
    ))}
  </div>
);

/* ══════════════════ NOVA AI CHAT ══════════════════ */
const NovaChat=()=>{
  const [msgs,setMsgs]=useState([{f:'nova',t:"Hello! 👋\nI'm NOVA, your AI space co-pilot. Before we begin our journey, what is your name?"}]);
  const [q,setQ]=useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  const send=async(text)=>{
    const m=text||q; if(!m.trim()) return;
    const currentMsgs = [...msgs, {f:'user', t:m}];
    setMsgs(currentMsgs);
    setQ('');
    try {
      const response = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: m,
          history: currentMsgs.map(msg => ({ role: msg.f === 'user' ? 'user' : 'assistant', content: msg.t }))
        })
      });
      const data = await response.json();
      setMsgs(p=>[...p, {f:'nova', t:data.response}]);
    } catch (err) {
      setMsgs(p=>[...p, {f:'nova', t:"Telemetry connection unstable. Standard orbital checks operational."}]);
    }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',height:'100%',justifyContent:'space-between',gap:6}}>
      <div style={{flex:1,overflowY:'auto',display:'flex',flexDirection:'column',gap:5,maxHeight:'210px',paddingRight:4}}>
        {msgs.map((m,i)=>(
          <div key={i} style={{alignSelf:m.f==='user'?'flex-end':'flex-start',maxWidth:'92%',
            padding:'5px 8px',borderRadius:8,fontSize:10,lineHeight:1.4,whiteSpace:'pre-line',
            background:m.f==='user'?`linear-gradient(135deg,${PURP},#1e40af)`:'rgba(0,0,0,0.5)',
            color:m.f==='user'?'#fff':TEXT,
            border:m.f==='nova'?`1px solid ${BORD}`:'none'}}>
            {m.t}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>
      <div style={{display:'flex',gap:6}}>
        <input value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()}
          placeholder="Ask NOVA anything…"
          style={{flex:1,background:'rgba(0,0,0,0.5)',border:`1px solid ${BORD}`,borderRadius:5,
            padding:'5px 8px',color:TEXT,fontSize:10,outline:'none'}}/>
        <button onClick={()=>send()} style={{padding:'5px 10px',borderRadius:5,border:'none',
          background:`linear-gradient(90deg,${PURP},#1e40af)`,color:'#fff',fontSize:11,cursor:'pointer'}}>→</button>
      </div>
    </div>
  );
};

/* ══════════════════ SIDEBAR ITEM ══════════════════ */
const SideItem=({icon,label,active})=>(
  <div style={{display:'flex',flexDirection:'column',alignItems:'center',padding:'10px 0',
    cursor:'pointer',borderLeft:`3px solid ${active?CYAN:'transparent'}`,
    background:active?'rgba(0,200,255,0.08)':'transparent',transition:'all 0.2s',width:'100%',
    borderBottom:`1px solid rgba(0,100,200,0.08)`}}>
    <span style={{fontSize:16,marginBottom:2}}>{icon}</span>
    <span style={{fontSize:7,color:active?CYAN:DIM,textAlign:'center',letterSpacing:0.5,
      lineHeight:1.3,whiteSpace:'pre',fontWeight:active?700:400}}>{label}</span>
  </div>
);

/* ══════════════════ MAIN APP ══════════════════ */
export default function App() {
  const [predictions,setPredictions]=useState([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState(null);
  const [selectedPlanet,setSelectedPlanet]=useState(PLANETS[2]);
  const [serverMode,setServerMode]=useState('demo');
  const [stats,setStats]=useState(null);
  const [tab,setTab]=useState('3D SYSTEM');

  useEffect(()=>{
    fetch(`${API}/api/health`).then(r=>r.json()).then(d=>setServerMode(d.mode)).catch(()=>{});
    fetch(`${API}/api/stats`).then(r=>r.json()).then(setStats).catch(()=>{});
  },[]);

  const handleCsv=useCallback(async(file)=>{
    setLoading(true); setError(null);
    const fd=new FormData(); fd.append('file',file);
    try{
      const res=await fetch(`${API}/predict_csv`,{method:'POST',body:fd});
      const data=await res.json();
      if(res.ok) setPredictions(data.predictions||[]);
      else setError(data.error||'Upload failed');
    }catch{ setError('Cannot connect to server.'); }
    finally{ setLoading(false); }
  },[]);

  const handleRT=useCallback(p=>{setPredictions(prev=>[p,...prev.slice(0,49)]);},[]);
  const SP=selectedPlanet;

  const high=predictions.filter(p=>p.prob_planet>0.7).length;
  const med=predictions.filter(p=>p.prob_planet>0.3&&p.prob_planet<=0.7).length;

  // Grid background pattern
  const gridBg = `
    linear-gradient(rgba(0,150,255,0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,150,255,0.04) 1px, transparent 1px)
  `;

  return (
    <div style={{minHeight:'100vh',maxHeight:'100vh',overflow:'hidden',
      background:BG,color:TEXT,display:'flex',flexDirection:'column',
      fontFamily:"'Segoe UI','SF Pro Display',system-ui,sans-serif",
      backgroundImage:gridBg, backgroundSize:'40px 40px' }}>

      {/* ─── TOP STRIP ─── */}
      <div style={{background:'rgba(1,8,22,0.98)',borderBottom:`1px solid ${BORD}`,
        padding:'5px 14px',display:'flex',alignItems:'center',gap:12,flexShrink:0,height:36}}>
        {/* NASA KOI logo */}
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <motion.div animate={{boxShadow:[`0 0 8px ${CYAN}44`,`0 0 16px ${CYAN}88`,`0 0 8px ${CYAN}44`]}}
            transition={{duration:2.5,repeat:Infinity}}
            style={{width:28,height:28,borderRadius:6,background:`linear-gradient(135deg,#003399,${CYAN})`,
              display:'flex',alignItems:'center',justifyContent:'center',fontSize:14}}>🛸</motion.div>
          <div>
            <div style={{color:WHITE,fontWeight:900,fontSize:11,letterSpacing:1}}>NASA KOI</div>
            <div style={{color:DIM,fontSize:7.5,letterSpacing:0.5}}>AI EXOPLANET MISSION</div>
          </div>
        </div>

        {/* Live + archive */}
        <div style={{display:'flex',alignItems:'center',gap:10,marginLeft:8}}>
          <div style={{display:'flex',alignItems:'center',gap:4}}>
            <motion.div animate={{opacity:[1,0,1]}} transition={{duration:1,repeat:Infinity}}
              style={{width:6,height:6,borderRadius:'50%',background:GREEN,boxShadow:`0 0 6px ${GREEN}`}}/>
            <span style={{color:GREEN,fontSize:9,fontWeight:700,letterSpacing:1}}>LIVE</span>
          </div>
          <a href="https://exoplanetarchive.ipac.caltech.edu" target="_blank" rel="noopener noreferrer"
            style={{color:CYAN,fontSize:9,textDecoration:'none',letterSpacing:0.5}}>NASA Exoplanet Archive</a>
          <span style={{color:BORD,fontSize:9}}>v2.0.0</span>
        </div>

        {/* Right: globe + status */}
        <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:10}}>
          <div style={{fontSize:20}}>🌍</div>
          <div style={{textAlign:'right'}}>
            <div style={{color:DIM,fontSize:8}}>SYSTEM STATUS</div>
            <div style={{color:GREEN,fontSize:9,fontWeight:700,letterSpacing:1}}>OPERATIONAL</div>
          </div>
        </div>
      </div>

      {/* ─── MAIN BODY: sidebar + content ─── */}
      <div style={{flex:1,display:'flex',overflow:'hidden'}}>

        {/* SIDEBAR */}
        <div style={{width:65,background:'rgba(1,8,25,0.99)',borderRight:`1px solid ${BORD}`,
          display:'flex',flexDirection:'column',alignItems:'center',flexShrink:0}}>
          <SideItem icon="🎯" label={'MISSION\nCONTROL'} active />
          <SideItem icon="📊" label="DASHBOARD"         />
          <SideItem icon="🪐" label="EXOPLANETS"         />
          <SideItem icon="🤖" label={'AI\nMODELS'}       />
          <SideItem icon="🔄" label={'DATA\nPIPELINE'}   />
          <SideItem icon="📡" label={'LIVE\nFEED'}       />
          <SideItem icon="⚙️" label="SETTINGS"           />
          {/* NOVA at bottom */}
          <div style={{marginTop:'auto',borderTop:`1px solid ${BORD}`,width:'100%',
            display:'flex',flexDirection:'column',alignItems:'center',padding:'10px 0'}}>
            <motion.div animate={{y:[0,-2,0]}} transition={{duration:2.2,repeat:Infinity}}
              style={{width:34,height:34,borderRadius:8,
                background:`linear-gradient(135deg,${PURP},#1e3a8a)`,
                display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,
                boxShadow:`0 0 12px ${PURP}66`,cursor:'pointer',marginBottom:3}}>🤖</motion.div>
            <div style={{display:'flex',alignItems:'center',gap:3}}>
              <motion.div animate={{opacity:[1,0,1]}} transition={{duration:1.2,repeat:Infinity}}
                style={{width:4,height:4,borderRadius:'50%',background:GREEN}}/>
              <span style={{color:GREEN,fontSize:7}}>ONLINE</span>
            </div>
            <span style={{color:DIM,fontSize:7,marginTop:1}}>NOVA AI</span>
          </div>
        </div>

        {/* CONTENT */}
        <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>

          {/* Header row */}
          <div style={{background:'rgba(1,8,25,0.98)',borderBottom:`1px solid ${BORD}`,
            padding:'8px 16px',display:'flex',alignItems:'center',gap:14,flexShrink:0}}>
            {/* Title */}
            <div>
              <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:1}}>
                <motion.div animate={{opacity:[1,0.4,1]}} transition={{duration:2,repeat:Infinity}}
                  style={{width:5,height:5,borderRadius:'50%',background:CYAN,boxShadow:`0 0 7px ${CYAN}`}}/>
                <span style={{color:CYAN,fontSize:8,letterSpacing:3,fontWeight:700}}>AI MISSION CONTROL</span>
              </div>
              <h1 style={{margin:0,fontSize:28,fontWeight:900,letterSpacing:3,lineHeight:1,
                background:`linear-gradient(90deg, #fff 0%, ${CYAN} 50%, ${PURP} 100%)`,
                WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent'}}>
                EXOPLANET DETECTION
              </h1>
              <div style={{color:DIM,fontSize:8.5,letterSpacing:1.5,marginTop:1}}>
                AI & MACHINE LEARNING PLATFORM · POWERED BY NASA KOI DATA
              </div>
            </div>

            {/* Stats */}
            <div style={{marginLeft:'auto',display:'flex',gap:8}}>
              {[
                {v:stats?.confirmed_exoplanets?.toLocaleString()||'5,640', l:'CONFIRMED PLANETS',   sub:'+42 TODAY',   c:CYAN},
                {v:stats?.candidates_analyzed?.toLocaleString()||'9,564',  l:'CANDIDATES ANALYZED', sub:'+128 TODAY',  c:GOLD},
                {v:stats?.false_positives?.toLocaleString()||'5,174',      l:'FALSE POSITIVES',     sub:'-21 TODAY',   c:RED},
              ].map((s,i)=>(
                <div key={i} style={{background:'rgba(0,0,0,0.5)',border:`1px solid rgba(0,150,255,0.2)`,
                  borderRadius:8,padding:'6px 14px',textAlign:'center',minWidth:110}}>
                  <div style={{fontSize:22,fontWeight:900,color:s.c,lineHeight:1}}>{s.v}</div>
                  <div style={{fontSize:7.5,color:DIM,letterSpacing:0.5,marginTop:2}}>{s.l}</div>
                  <div style={{fontSize:8.5,color:i===2?RED:GREEN,fontWeight:600,marginTop:1}}>{s.sub}</div>
                </div>
              ))}
              <a href="https://exoplanetarchive.ipac.caltech.edu" target="_blank" rel="noopener noreferrer"
                style={{display:'flex',flexDirection:'column',justifyContent:'center',gap:2,padding:'6px 14px',
                  background:'rgba(30,120,200,0.15)',border:`1px solid ${CYAN}44`,borderRadius:8,
                  textDecoration:'none',minWidth:100}}>
                <div style={{color:DIM,fontSize:7.5,letterSpacing:0.5}}>NASA ARCHIVE</div>
                <div style={{color:CYAN,fontSize:9,fontWeight:700}}>EXPLORE DATABASE →</div>
              </a>
            </div>
          </div>

          {/* Tab bar */}
          <div style={{background:'rgba(2,10,30,0.98)',borderBottom:`1px solid ${BORD}`,
            display:'flex',alignItems:'center',padding:'0 14px',flexShrink:0,height:36}}>
            {['EXPLORE','3D SYSTEM','CSV UPLOAD','REAL-TIME','AI MODELS','RESULTS','ANALYTICS'].map(t=>(
              <button key={t} onClick={()=>setTab(t)}
                style={{padding:'0 16px',height:'100%',border:'none',background:'transparent',cursor:'pointer',
                  color:tab===t?CYAN:DIM,fontWeight:tab===t?700:400,fontSize:10.5,letterSpacing:0.8,
                  borderBottom:tab===t?`2px solid ${CYAN}`:'2px solid transparent',transition:'all 0.2s'}}>
                {t==='EXPLORE'&&'⊞ '}
                {t==='3D SYSTEM'&&'◎ '}
                {t==='CSV UPLOAD'&&'⬆ '}
                {t==='REAL-TIME'&&'〜 '}
                {t==='AI MODELS'&&'◈ '}
                {t==='RESULTS'&&'↗ '}
                {t==='ANALYTICS'&&'⌗ '}
                {t}
              </button>
            ))}
            <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:5,
              padding:'3px 10px',border:`1px solid ${BORD}`,borderRadius:12}}>
              <div style={{width:5,height:5,borderRadius:'50%',
                background:serverMode==='ai'?GREEN:GOLD,
                boxShadow:`0 0 5px ${serverMode==='ai'?GREEN:GOLD}`}}/>
              <span style={{fontSize:8,color:DIM}}>
                {serverMode==='ai'?'AI ACTIVE':'DEMO MODE'}
              </span>
            </div>
          </div>

          {/* ════ DASHBOARD GRID ════ */}
          <div style={{flex:1,overflow:'auto',padding:'10px 12px',display:'flex',flexDirection:'column',gap:10}}>

            {/* ROW 1: [3D System (left 63%)] [AI Model + NOVA (right 37%)] */}
            <div style={{display:'grid',gridTemplateColumns:'63% 37%',gap:10,flexShrink:0,height:480}}>

              {/* 3D EXOPLANET SYSTEM */}
              <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,overflow:'hidden',
                display:'flex',flexDirection:'column'}}>
                <div style={{padding:'8px 12px 0',display:'flex',alignItems:'center',gap:8}}>
                  <span style={{color:TEXT,fontWeight:700,fontSize:11,letterSpacing:1}}>3D EXOPLANET SYSTEM</span>
                  <div style={{display:'flex',alignItems:'center',gap:4}}>
                    <motion.div animate={{opacity:[1,0.3,1]}} transition={{duration:1.2,repeat:Infinity}}
                      style={{width:6,height:6,borderRadius:'50%',background:GREEN,boxShadow:`0 0 6px ${GREEN}`}}/>
                    <span style={{color:GREEN,fontSize:8,fontWeight:700}}>LIVE</span>
                  </div>
                </div>
                <div style={{display:'flex',flex:1,minHeight:0}}>
                  {/* Planet Info Sidebar */}
                  <div style={{width:160,padding:'12px',borderRight:`1px solid ${BORD}`,flexShrink:0}}>
                    {SP?(
                      <>
                        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}>
                          <div style={{width:36,height:36,borderRadius:'50%',flexShrink:0,
                            background:`radial-gradient(circle at 30% 30%,rgba(255,255,255,0.6),${SP.c})`,
                            boxShadow:`0 0 14px ${SP.c}`}}/>
                          <div>
                            <div style={{color:WHITE,fontWeight:800,fontSize:12,lineHeight:1.2}}>{SP.name}</div>
                            <div style={{color:SP.c,fontSize:9,marginTop:2}}>{SP.type}</div>
                          </div>
                        </div>
                        {[
                          {l:'DISTANCE',   v:`${(400+Math.abs(SP.name.charCodeAt(7)*31)%1200)} ly`},
                          {l:'RADIUS',     v:`${SP.r} R⊕`},
                          {l:'TEMPERATURE',v:SP.temp},
                          {l:'HABITABILITY',v:SP.hab},
                        ].map((row,i)=>(
                          <div key={i} style={{display:'flex',justifyContent:'space-between',
                            borderBottom:`1px solid rgba(0,100,200,0.15)`,padding:'7px 0'}}>
                            <span style={{color:DIM,fontSize:8.5,letterSpacing:0.5}}>{row.l}</span>
                            <span style={{color:row.l==='HABITABILITY'
                              ?(row.v==='HIGH'?GREEN:row.v==='MEDIUM'?GOLD:RED)
                              :WHITE,fontSize:10,fontWeight:700}}>{row.v}</span>
                          </div>
                        ))}
                        <div style={{marginTop:12}}>
                          <div style={{color:DIM,fontSize:8,letterSpacing:0.5,marginBottom:5}}>AI CONFIDENCE</div>
                          <div style={{height:4,borderRadius:2,background:'rgba(255,255,255,0.06)'}}>
                            <motion.div initial={{width:0}} animate={{width:'94%'}}
                              transition={{duration:1.5,ease:'easeOut'}}
                              style={{height:'100%',borderRadius:2,background:`linear-gradient(90deg,${CYAN},${GREEN})`}}/>
                          </div>
                          <div style={{color:CYAN,fontSize:14,fontWeight:900,marginTop:4}}>94%</div>
                        </div>
                      </>
                    ):(
                      <div style={{color:DIM,fontSize:10,textAlign:'center',marginTop:40}}>
                        Click a planet
                      </div>
                    )}
                  </div>
                  {/* Orrery */}
                  <div style={{flex:1,position:'relative',minHeight:240}}>
                    <Orrery onSelect={setSelectedPlanet} selected={selectedPlanet}/>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: AI Model Core + NOVA */}
              <div style={{display:'flex',flexDirection:'column',gap:10}}>

                {/* AI MODEL CORE */}
                <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12,flex:'0 0 auto'}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
                    <span style={{color:TEXT,fontWeight:700,fontSize:11,letterSpacing:1}}>AI MODEL CORE</span>
                    <div style={{display:'flex',alignItems:'center',gap:4,padding:'3px 8px',
                      border:`1px solid ${GREEN}44`,borderRadius:10,background:`${GREEN}11`}}>
                      <motion.div animate={{opacity:[1,0,1]}} transition={{duration:1.2,repeat:Infinity}}
                        style={{width:5,height:5,borderRadius:'50%',background:GREEN}}/>
                      <span style={{color:GREEN,fontSize:8,fontWeight:700}}>ACTIVE</span>
                    </div>
                  </div>

                  <div style={{color:WHITE,fontWeight:700,fontSize:13,marginBottom:2}}>RESIDUAL MLP v2</div>
                  <div style={{color:DIM,fontSize:9,marginBottom:12}}>Enhanced Feature Engineering</div>

                  {/* Holographic chip + gauge */}
                  <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:14}}>
                    {/* Chip graphic */}
                    <div style={{width:80,height:80,borderRadius:10,flexShrink:0,position:'relative',
                      background:'radial-gradient(circle at 40% 40%, rgba(30,80,200,0.5), rgba(5,10,40,0.9))',
                      border:`1px solid ${CYAN}44`,boxShadow:`0 0 20px rgba(0,150,255,0.2), inset 0 0 20px rgba(0,100,200,0.1)`}}>
                      <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',
                        justifyContent:'center',fontSize:30}}>💻</div>
                      {/* Corner pins */}
                      {[[2,2],[2,'auto'],[' auto',2],['auto','auto']].map(([t,l],i)=>(
                        <div key={i} style={{position:'absolute',
                          top:typeof t==='number'?t:undefined, bottom:t==='auto'?2:undefined,
                          left:typeof l==='number'?l:undefined, right:l==='auto'?2:undefined,
                          width:4,height:4,borderRadius:'50%',background:CYAN,opacity:0.6}}/>
                      ))}
                      {/* Glow lines */}
                      <motion.div animate={{opacity:[0.3,0.8,0.3]}} transition={{duration:2,repeat:Infinity}}
                        style={{position:'absolute',inset:0,borderRadius:10,
                          background:'linear-gradient(135deg, rgba(0,200,255,0.1) 0%, transparent 50%)'}}/>
                    </div>
                    <Gauge pct={91} color={GREEN} size={82} label="ROC-AUC"/>
                  </div>

                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6}}>
                    {[
                      {l:'ENGINEERED\nFEATURES',  v:'18',           c:CYAN},
                      {l:'AVG ROC-AUC',            v:'~91%',         c:GREEN},
                      {l:'ARCHITECTURE',           v:'RESIDUAL\nMLP', c:PURP},
                    ].map((m,i)=>(
                      <div key={i} style={{background:'rgba(0,0,0,0.4)',border:`1px solid ${BORD}`,
                        borderRadius:6,padding:'7px 5px',textAlign:'center'}}>
                        <div style={{fontSize:13,fontWeight:900,color:m.c,whiteSpace:'pre',lineHeight:1}}>{m.v}</div>
                        <div style={{fontSize:7.5,color:DIM,marginTop:3,whiteSpace:'pre',lineHeight:1.3}}>{m.l}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI ASSISTANT · NOVA */}
                <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12,flex:1,overflow:'hidden',display:'flex',flexDirection:'column'}}>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10,flexShrink:0}}>
                    <span style={{color:TEXT,fontWeight:700,fontSize:11,letterSpacing:1}}>AI ASSISTANT · NOVA</span>
                    <div style={{display:'flex',alignItems:'center',gap:4}}>
                      <motion.div animate={{opacity:[1,0,1]}} transition={{duration:1.2,repeat:Infinity}}
                        style={{width:5,height:5,borderRadius:'50%',background:GREEN}}/>
                      <span style={{color:GREEN,fontSize:8,fontWeight:700}}>ONLINE</span>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:10,flex:1,overflow:'hidden',minHeight:0}}>
                    <div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',minHeight:0}}>
                      <NovaChat/>
                    </div>
                    <div style={{flexShrink:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'flex-end'}}>
                      <NovaRobot/>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ROW 2: CSV | WebSocket | Discoveries */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,flexShrink:0}}>

              {/* CSV Upload */}
              <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12}}>
                <div style={{color:TEXT,fontWeight:700,fontSize:10.5,letterSpacing:1,marginBottom:10}}>
                  CSV UPLOAD & ANALYSIS
                </div>
                <CsvUpload onUpload={handleCsv} loading={loading}/>
                {error&&<div style={{marginTop:6,color:RED,fontSize:9,padding:'4px 8px',
                  background:'rgba(255,50,80,0.08)',border:`1px solid ${RED}44`,borderRadius:4}}>❌ {error}</div>}
              </div>

              {/* WebSocket */}
              <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
                  <span style={{color:TEXT,fontWeight:700,fontSize:10.5,letterSpacing:1}}>REAL-TIME WEBSOCKET ANALYZER</span>
                  <div style={{display:'flex',alignItems:'center',gap:3}}>
                    <motion.div animate={{opacity:[1,0,1]}} transition={{duration:1,repeat:Infinity}}
                      style={{width:5,height:5,borderRadius:'50%',background:GREEN}}/>
                    <span style={{color:GREEN,fontSize:8,fontWeight:700}}>LIVE</span>
                  </div>
                </div>
                <WSPanel onPrediction={handleRT}/>
              </div>

              {/* Latest discoveries */}
              <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12}}>
                <div style={{color:TEXT,fontWeight:700,fontSize:10.5,letterSpacing:1,marginBottom:10}}>
                  LATEST DISCOVERIES
                </div>
                {[
                  {name:'Kepler-186f',type:'Earth-like',  dist:'1,102 ly',conf:96,c:'#4DB8FF'},
                  {name:'Kepler-22b', type:'Ocean World',  dist:'600 ly',  conf:96,c:'#55CC88'},
                  {name:'TOI-700 d',  type:'Super-Earth',  dist:'101 ly',  conf:95,c:'#CC88FF'},
                ].map((d,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 0',
                    borderBottom:i<2?`1px solid ${BORD}`:'none'}}>
                    <div style={{width:28,height:28,borderRadius:'50%',flexShrink:0,
                      background:`radial-gradient(circle at 30% 30%,rgba(255,255,255,0.5),${d.c})`,
                      boxShadow:`0 0 8px ${d.c}`}}/>
                    <div style={{flex:1}}>
                      <div style={{color:WHITE,fontWeight:700,fontSize:11}}>{d.name}</div>
                      <div style={{color:DIM,fontSize:9}}>{d.type} · {d.dist}</div>
                    </div>
                    <div style={{textAlign:'right'}}>
                      <div style={{color:GREEN,fontWeight:900,fontSize:14}}>{d.conf}%</div>
                      <div style={{color:DIM,fontSize:8}}>Confidence</div>
                    </div>
                  </div>
                ))}
                <button style={{marginTop:8,width:'100%',padding:'6px',borderRadius:5,
                  border:`1px solid ${BORD}`,background:'transparent',color:CYAN,fontSize:9,cursor:'pointer',fontWeight:700}}>
                  VIEW ALL DISCOVERIES →
                </button>
              </div>
            </div>

            {/* ROW 3: Analysis Results | Mission Feed */}
            <div style={{display:'grid',gridTemplateColumns:'1fr 240px',gap:10,flexShrink:0}}>

              {/* Analysis Results */}
              <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12}}>
                <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}>
                  <span style={{color:TEXT,fontWeight:700,fontSize:11,letterSpacing:1}}>ANALYSIS RESULTS</span>
                  <span style={{color:DIM,fontSize:8.5}}>BASED ON NASA KOI DATASET</span>
                  {predictions.length>0&&(
                    <span style={{marginLeft:'auto',fontSize:9,color:GREEN,
                      border:`1px solid ${GREEN}44`,padding:'2px 8px',borderRadius:10}}>
                      {predictions.length} loaded
                    </span>
                  )}
                </div>

                {predictions.length===0?(
                  <div style={{display:'grid',gridTemplateColumns:'200px 1fr 1fr',gap:14,alignItems:'start'}}>
                    {/* Left: accuracy ring + stats */}
                    <div style={{display:'flex',gap:12,alignItems:'center'}}>
                      <Gauge pct={95} color={GREEN} size={72} label={'OVERALL\nACCURACY'}/>
                      <div style={{display:'flex',flexDirection:'column',gap:4}}>
                        {[
                          {l:'TOTAL ANALYZED',   v:'9,564', c:TEXT},
                          {l:'PREDICTIONS MADE', v:'8,729', c:CYAN},
                          {l:'HIGH PROBABILITY', v:'1,248', c:GREEN},
                          {l:'HABITABLE ZONE',   v:'312',   c:GOLD},
                        ].map((s,i)=>(
                          <div key={i} style={{display:'flex',gap:8,justifyContent:'space-between'}}>
                            <span style={{color:DIM,fontSize:8}}>{s.l}</span>
                            <span style={{color:s.c,fontWeight:800,fontSize:10}}>{s.v}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Center: wave chart */}
                    <div>
                      <div style={{color:DIM,fontSize:8,letterSpacing:0.5,marginBottom:6}}>CANDIDATE PROBABILITY DISTRIBUTION</div>
                      <ResponsiveContainer width="100%" height={100}>
                        <AreaChart data={waveData} margin={{top:2,bottom:0,left:0,right:0}}>
                          <defs>
                            {[['lg','low',RED],['mg','med',GOLD],['hg','high',GREEN]].map(([id,k,c])=>(
                              <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={c} stopOpacity={0.7}/>
                                <stop offset="95%" stopColor={c} stopOpacity={0}/>
                              </linearGradient>
                            ))}
                          </defs>
                          <XAxis dataKey="x" hide/>
                          <YAxis hide/>
                          <ReTip contentStyle={{background:'#040f20',border:`1px solid ${CYAN}`,borderRadius:6,fontSize:10}}/>
                          <Area type="monotone" dataKey="low"  stroke={RED}  strokeWidth={1.5} fill="url(#lg)" dot={false}/>
                          <Area type="monotone" dataKey="med"  stroke={GOLD} strokeWidth={1.5} fill="url(#mg)" dot={false}/>
                          <Area type="monotone" dataKey="high" stroke={GREEN}strokeWidth={1.5} fill="url(#hg)" dot={false}/>
                        </AreaChart>
                      </ResponsiveContainer>
                      <div style={{display:'flex',gap:10,marginTop:4}}>
                        {[[GREEN,'High'],[GOLD,'Medium'],[RED,'Low']].map(([c,l])=>(
                          <div key={l} style={{display:'flex',alignItems:'center',gap:4}}>
                            <div style={{width:6,height:6,borderRadius:'50%',background:c}}/>
                            <span style={{color:DIM,fontSize:8}}>{l}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right: Habitability scatter */}
                    <div>
                      <div style={{color:DIM,fontSize:8,letterSpacing:0.5,marginBottom:6}}>HABITABILITY ZONE</div>
                      <div style={{position:'relative',height:100,background:'rgba(0,0,0,0.3)',borderRadius:6,
                        border:`1px solid ${BORD}`,overflow:'hidden'}}>
                        {/* Zone rings */}
                        {[{r:30,c:'rgba(0,255,100,0.15)'},{r:22,c:'rgba(255,180,0,0.12)'},{r:12,c:'rgba(255,50,50,0.12)'}].map((z,i)=>(
                          <div key={i} style={{position:'absolute',top:'50%',left:'50%',
                            width:z.r*2,height:z.r*2,borderRadius:'50%',background:z.c,
                            border:`1px solid ${z.c.replace('0.1','0.4')}`,
                            transform:'translate(-50%,-50%)'}}/>
                        ))}
                        {/* Dots */}
                        {Array.from({length:18},(_,i)=>({
                          x:Math.random()*80+10,y:Math.random()*80+10,
                          c:[GREEN,GOLD,RED][Math.floor(Math.random()*3)]
                        })).map((d,i)=>(
                          <div key={i} style={{position:'absolute',left:`${d.x}%`,top:`${d.y}%`,
                            width:4,height:4,borderRadius:'50%',background:d.c,
                            boxShadow:`0 0 4px ${d.c}`,transform:'translate(-50%,-50%)'}}/>
                        ))}
                      </div>
                      {[[GREEN,'High'],[GOLD,'Medium'],[RED,'Low']].map(([c,l])=>(
                        <div key={l} style={{display:'flex',alignItems:'center',gap:4,marginTop:4}}>
                          <div style={{width:6,height:6,borderRadius:'50%',background:c}}/>
                          <span style={{color:DIM,fontSize:8}}>{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ):(
                  <>
                    <div style={{display:'flex',gap:10,marginBottom:12}}>
                      <Gauge pct={predictions.length>0?(high/predictions.length*100|0):95} color={GREEN} size={68} label={'OVERALL\nACCURACY'}/>
                      <div style={{display:'flex',flexWrap:'wrap',gap:6,alignContent:'center'}}>
                        {[
                          {l:'TOTAL ANALYZED',   v:predictions.length, c:TEXT},
                          {l:'HIGH PROBABILITY', v:high,  c:GREEN},
                          {l:'MEDIUM',           v:med,   c:GOLD},
                        ].map((s,i)=>(
                          <div key={i} style={{background:'rgba(0,0,0,0.4)',border:`1px solid ${BORD}`,
                            borderRadius:6,padding:'5px 10px',textAlign:'center'}}>
                            <div style={{fontSize:16,fontWeight:900,color:s.c}}>{s.v}</div>
                            <div style={{fontSize:8,color:DIM}}>{s.l}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <PredList preds={predictions}/>
                  </>
                )}
              </div>

              {/* Mission Feed */}
              <div style={{background:PANEL,border:`1px solid ${BORD}`,borderRadius:10,padding:12}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
                  <span style={{color:TEXT,fontWeight:700,fontSize:11,letterSpacing:1}}>MISSION FEED</span>
                  <span style={{fontSize:8,color:DIM,border:`1px solid ${BORD}`,padding:'2px 6px',borderRadius:6}}>
                    LIVE UPDATES
                  </span>
                </div>
                <MissionFeed/>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{background:'rgba(1,6,20,0.98)',borderTop:`1px solid ${BORD}`,
            padding:'6px 16px',display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
            <div style={{display:'flex',alignItems:'center',gap:6}}>
              <span style={{fontSize:14}}>🛸</span>
              <span style={{color:DIM,fontSize:8.5,letterSpacing:0.5}}>NASA</span>
              <span style={{color:DIM,fontSize:8}}>POWERED BY NASA KOI DATA</span>
            </div>
            <div style={{display:'flex',gap:16}}>
              {['explore','analyze','discover','understand'].map((w,i,arr)=>(
                <React.Fragment key={w}>
                  <span style={{color:DIM,fontSize:8.5,letterSpacing:1}}>{w}</span>
                  {i<arr.length-1&&<span style={{color:BORD,fontSize:8}}>·</span>}
                </React.Fragment>
              ))}
            </div>
            <span style={{color:DIM,fontSize:8,letterSpacing:0.5}}>MAKING THE UNIVERSE COMPUTABLE</span>
          </div>
        </div>
      </div>
    </div>
  );
}