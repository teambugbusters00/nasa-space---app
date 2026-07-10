# dataset.py — Enhanced with stronger augmentation v2
import numpy as np
import torch
from torch.utils.data import Dataset
import random


# ── Augmentation helpers ──────────────────────────────────────────────────────

def add_noise(x, scale=0.003):
    """Additive gaussian noise to simulate photon noise."""
    return x + np.random.normal(0, scale, size=x.shape)


def random_shift_phase(x, max_shift=5):
    """Circular shift (valid because light curves are periodic)."""
    s = np.random.randint(-max_shift, max_shift + 1)
    return np.roll(x, s)


def random_scale_flux(x, scale_range=0.10):
    """Multiply flux by a small factor (±10%) — simulates calibration error."""
    factor = 1.0 + np.random.uniform(-scale_range, scale_range)
    return x * factor


def random_flip(x):
    """Horizontal flip — valid for symmetric transit shape."""
    return x[::-1].copy()


def random_mask(x, min_len=3, max_len=12):
    """Zero out a random window to simulate missing cadences."""
    i = np.random.randint(0, max(1, len(x) - max_len))
    length = np.random.randint(min_len, max_len)
    out = x.copy()
    out[i: i + length] = 0.0
    return out


# ── Dataset ───────────────────────────────────────────────────────────────────

class LC_Dataset(Dataset):
    """
    PyTorch Dataset for phase-folded light curves.

    Augmentations (training only):
      • Additive gaussian noise          (p = 0.5)
      • Random circular phase shift      (p = 0.5)
      • Random flux scaling ±10%         (p = 0.4)   ← NEW
      • Horizontal flip                  (p = 0.3)   ← NEW
      • Random cadence masking           (p = 0.25)  ← increased from 0.15
    """

    def __init__(self, npzfile, indices=None, augment=False):
        data = np.load(npzfile, allow_pickle=True)
        self.X = data['X']     # (N, L)
        self.y = data['y']
        self.augment = augment
        if indices is not None:
            self.X = self.X[indices]
            self.y = self.y[indices]

    def __len__(self):
        return len(self.X)

    def __getitem__(self, idx):
        x = self.X[idx].astype(np.float32)

        if self.augment:
            if random.random() < 0.50:
                x = add_noise(x, scale=0.002 + random.random() * 0.004)
            if random.random() < 0.50:
                x = random_shift_phase(x, max_shift=6)
            if random.random() < 0.40:          # NEW
                x = random_scale_flux(x, scale_range=0.10)
            if random.random() < 0.30:          # NEW
                x = random_flip(x)
            if random.random() < 0.25:          # increased from 0.15
                x = random_mask(x)

        x = np.expand_dims(x, 0)  # (1, L)
        return (
            torch.tensor(x, dtype=torch.float32),
            torch.tensor(self.y[idx], dtype=torch.long)
        )