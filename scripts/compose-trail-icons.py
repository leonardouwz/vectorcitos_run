"""Convierte los PNG de scripts/render-trail-icons.cjs en public/icons/<id>.webp (128x128). Uso: python3 scripts/compose-trail-icons.py <carpeta> id1 id2 ..."""
import sys
from pathlib import Path
from PIL import Image
src, ids = Path(sys.argv[1]), sys.argv[2:]
out = Path(__file__).resolve().parent.parent / "public" / "icons"
for id in ids:
    im = Image.open(src / f"{id}.png").convert("RGBA"); box = im.getbbox()
    im = im.crop(box) if box else im; s = max(im.size) ; sq = Image.new("RGBA", (s + 20, s + 20), (0, 0, 0, 0)); sq.paste(im, ((s + 20 - im.width) // 2, (s + 20 - im.height) // 2))
    sq.resize((128, 128), Image.LANCZOS).save(out / f"{id}.webp", "WEBP", quality=92); print("ok", id)
