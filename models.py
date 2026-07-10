# models.py  — Improved Architecture v2
import torch
import torch.nn as nn
import torch.nn.functional as F


# ─────────────────────────────────────────────
#  Shared constants (must match preprocess.py)
# ─────────────────────────────────────────────
N_CATALOG_FEATURES = 18   # expanded feature set (was 13)


# ─────────────────────────────────────────────
#  Light-curve building blocks
# ─────────────────────────────────────────────
class ConvBlock(nn.Module):
    """Conv1d → BatchNorm → GELU (smoother than ReLU for signals)"""
    def __init__(self, in_ch, out_ch, k, p):
        super().__init__()
        self.conv = nn.Conv1d(in_ch, out_ch, kernel_size=k, padding=p)
        self.bn   = nn.BatchNorm1d(out_ch)
        self.act  = nn.GELU()

    def forward(self, x):
        return self.act(self.bn(self.conv(x)))


class SEBlock(nn.Module):
    """Squeeze-and-Excitation channel attention — boosts key frequency patterns."""
    def __init__(self, channels, reduction=8):
        super().__init__()
        self.pool = nn.AdaptiveAvgPool1d(1)
        self.fc   = nn.Sequential(
            nn.Linear(channels, channels // reduction, bias=False),
            nn.ReLU(),
            nn.Linear(channels // reduction, channels, bias=False),
            nn.Sigmoid()
        )

    def forward(self, x):
        b, c, _ = x.shape
        w = self.pool(x).view(b, c)
        w = self.fc(w).view(b, c, 1)
        return x * w


class TimeCNN(nn.Module):
    """1-D CNN with SE attention for phase-folded light curves."""
    def __init__(self, in_len):
        super().__init__()
        self.block1 = ConvBlock(1, 32, 7, 3)
        self.se1    = SEBlock(32)
        self.pool1  = nn.MaxPool1d(2)

        self.block2 = ConvBlock(32, 64, 5, 2)
        self.se2    = SEBlock(64)
        self.pool2  = nn.MaxPool1d(2)

        self.block3 = ConvBlock(64, 128, 3, 1)
        self.se3    = SEBlock(128)

        self.global_pool = nn.AdaptiveAvgPool1d(1)
        self.proj = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128, 128),
            nn.GELU(),
            nn.Dropout(0.2)
        )

    def forward(self, x):
        x = self.pool1(self.se1(self.block1(x)))
        x = self.pool2(self.se2(self.block2(x)))
        x = self.se3(self.block3(x))
        x = self.global_pool(x)
        return self.proj(x)          # (B, 128)


class SimpleTransformer(nn.Module):
    """Transformer encoder for capturing global transit shape patterns."""
    def __init__(self, seq_len, d_model=64, nhead=4, num_layers=2):
        super().__init__()
        self.proj = nn.Conv1d(1, d_model, kernel_size=3, padding=1)
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=d_model, nhead=nhead,
            dim_feedforward=256, dropout=0.1,
            activation='gelu', batch_first=True
        )
        self.encoder = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.pool = nn.AdaptiveAvgPool1d(1)
        self.fc   = nn.Sequential(
            nn.Linear(d_model, 64),
            nn.GELU(),
            nn.Dropout(0.1)
        )

    def forward(self, x):
        x = self.proj(x)             # (B, d_model, L)
        x = x.permute(0, 2, 1)      # (B, L, d_model)
        x = self.encoder(x)          # (B, L, d_model)
        x = x.permute(0, 2, 1)      # (B, d_model, L)
        x = self.pool(x).squeeze(-1) # (B, d_model)
        return self.fc(x)            # (B, 64)


# ─────────────────────────────────────────────
#  Tabular (catalog-features) branch
# ─────────────────────────────────────────────
class ResidualBlock(nn.Module):
    """Fully-connected residual block for tabular data."""
    def __init__(self, dim, dropout=0.3):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(dim, dim),
            nn.LayerNorm(dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(dim, dim),
            nn.LayerNorm(dim)
        )
        self.act = nn.GELU()

    def forward(self, x):
        return self.act(x + self.net(x))


class TabularMLP(nn.Module):
    """MLP with residual blocks — works much better on small tabular feature sets."""
    def __init__(self, n_features, hidden=64, dropout=0.3):
        super().__init__()
        self.input_norm = nn.LayerNorm(n_features)
        self.embed = nn.Sequential(
            nn.Linear(n_features, hidden),
            nn.GELU()
        )
        self.res1 = ResidualBlock(hidden, dropout)
        self.res2 = ResidualBlock(hidden, dropout)
        self.out  = nn.Sequential(
            nn.Linear(hidden, 32),
            nn.GELU()
        )

    def forward(self, x):
        x = self.input_norm(x)
        x = self.embed(x)
        x = self.res1(x)
        x = self.res2(x)
        return self.out(x)           # (B, 32)


# ─────────────────────────────────────────────
#  Full fusion model
# ─────────────────────────────────────────────
class FullModel(nn.Module):
    """
    Two modes:
      - catalog_only=True  → TabularMLP (18 features) → classifier
      - catalog_only=False → TimeCNN + Transformer [+ optional TabularMLP] → classifier
    """
    def __init__(self, seq_len=201, n_tab_features=N_CATALOG_FEATURES, catalog_only=False):
        super().__init__()
        self.catalog_only = catalog_only

        if catalog_only:
            self.catalog_net = TabularMLP(n_tab_features)
            final_in = 32
        else:
            self.cnn   = TimeCNN(seq_len)
            self.trans = SimpleTransformer(seq_len)
            self.use_tab = n_tab_features > 0
            if self.use_tab:
                self.tab = TabularMLP(n_tab_features)
                final_in = 128 + 64 + 32
            else:
                final_in = 128 + 64

        self.classifier = nn.Sequential(
            nn.Linear(final_in, 128),
            nn.GELU(),
            nn.Dropout(0.3),
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Dropout(0.2),
            nn.Linear(64, 2)          # logits for [not-planet, planet]
        )

    def forward(self, x, tab=None):
        if self.catalog_only:
            features = self.catalog_net(x)
        else:
            v1 = self.cnn(x)          # (B, 128)
            v2 = self.trans(x)        # (B, 64)
            if self.use_tab and tab is not None:
                vt = self.tab(tab)
                features = torch.cat([v1, v2, vt], dim=1)
            else:
                features = torch.cat([v1, v2], dim=1)

        return self.classifier(features)  # logits (B, 2)

    def predict_proba(self, x, tab=None):
        """Returns (prob_planet, confidence) tuple."""
        logits = self.forward(x, tab)
        probs  = torch.softmax(logits, dim=1)
        prob_planet = probs[:, 1]
        # confidence = how far from 0.5 (0=uncertain, 1=certain)
        confidence  = (torch.abs(prob_planet - 0.5) * 2)
        return prob_planet, confidence