"""Reproject the licensed local equirectangular night texture to one Mercator z0 tile.

Requires Pillow and NumPy; only needed when rebuilding the texture, not for hosting.
City lights are decorative imagery, never evidence for a FOG location.
"""
from pathlib import Path
import numpy as np
from PIL import Image

assets = Path(__file__).resolve().parents[1] / 'assets'
source = Image.open(assets / 'earth-night.jpg').convert('RGB').resize((4096, 2048))
pixels = np.asarray(source, dtype=np.float32) / 255
latitude = np.arctan(np.sinh(np.pi * (1 - 2 * (np.arange(4096) + .5) / 4096)))
y = np.clip((.5 - latitude / np.pi) * 2048 - .5, 0, 2047)
lo = np.floor(y).astype(int)
t = (y - lo)[:, None, None]
sample = pixels[lo] * (1 - t) + pixels[np.minimum(lo + 1, 2047)] * t
light = np.maximum(0, sample[:, :, 0] - sample[:, :, 2] * .72)
terrain = np.sum(sample * [.2126, .7152, .0722], axis=2)
surface = (sample * .58 + terrain[:, :, None] * .42) * [.30, .39, .46]
color = surface + np.power(light, .8)[:, :, None] * np.array([1.5, 1.10, .52]) * 2.9
Image.fromarray(np.uint8(np.clip(color, 0, 1) * 255)).save(assets / 'earth-night-mercator.jpg', quality=84, optimize=True)
