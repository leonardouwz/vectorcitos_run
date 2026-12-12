"""Une las capturas sobre fondo negro (-k) y blanco (-w) de scripts/render-icons.cjs en un icono con transparencia limpia
(public/icons/<id>.webp, 128x128). Uso: python3 scripts/compose-icons.py <carpeta> id1 id2 ..."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

src, ids = Path(sys.argv[1]), sys.argv[2:]
out = Path(__file__).resolve().parent.parent / "public" / "icons"
for id in ids:
    k = np.asarray(Image.open(src / f"{id}-k.png").convert("RGB"), dtype=np.float32)
    w = np.asarray(Image.open(src / f"{id}-w.png").convert("RGB"), dtype=np.float32)
    a = np.clip(1.0 - (w - k).mean(axis=2) / 255.0, 0, 1)          # un pixel opaco es igual sobre negro y sobre blanco
    rgb = np.where(a[..., None] > 0.01, k / np.maximum(a[..., None], 0.01), 0)
    img = np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8)
    im = Image.fromarray(img, "RGBA")
    box = Image.fromarray((a > 0.06).astype(np.uint8) * 255).getbbox()
    if not box: print("vacío:", id); continue
    l, t, r, b = box; s = max(r - l, b - t); pad = int(s * 0.10)
    cx, cy = (l + r) // 2, (t + b) // 2; h = s // 2 + pad
    sq = Image.new("RGBA", (2 * h, 2 * h), (0, 0, 0, 0)); sq.paste(im.crop((cx - h, cy - h, cx + h, cy + h)), (0, 0))
    sq.resize((128, 128), Image.LANCZOS).save(out / f"{id}.webp", "WEBP", quality=92)
    print("ok", id)
