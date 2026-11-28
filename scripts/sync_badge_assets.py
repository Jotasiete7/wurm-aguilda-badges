import os
import io
import json
import hashlib
import urllib.request
from PIL import Image

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BADGES_DIR = os.path.join(ROOT_DIR, "public", "badges")
MANIFEST_PATH = os.path.join(ROOT_DIR, "src", "lib", "badgeManifest.json")
ENV_PATH = os.path.join(ROOT_DIR, ".env.local")


def load_env(path):
    env = {}
    if not os.path.exists(path):
        return env
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def main():
    os.makedirs(BADGES_DIR, exist_ok=True)
    env = load_env(ENV_PATH)
    supa_url = env.get("NEXT_PUBLIC_SUPABASE_URL")
    supa_key = env.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")

    if supa_url and supa_key:
        req = urllib.request.Request(
            f"{supa_url}/rest/v1/badges?select=id,name,image_url",
            headers={"apikey": supa_key, "Authorization": f"Bearer {supa_key}"},
        )
        try:
            raw = urllib.request.urlopen(req, timeout=15).read()
            badges = json.loads(raw.decode("utf-8"))
        except Exception as e:
            print(f"[warn] Could not fetch badges from Supabase: {e}")
            badges = []
    else:
        badges = []

    # Download any missing -full.webp first
    for b in badges:
        bid = b["id"]
        full_path = os.path.join(BADGES_DIR, f"{bid}-full.webp")
        if not os.path.exists(full_path) and b.get("image_url"):
            try:
                r = urllib.request.Request(b["image_url"], headers={"User-Agent": "Mozilla/5.0"})
                data = urllib.request.urlopen(r, timeout=15).read()
                im = Image.open(io.BytesIO(data)).convert("RGBA")
                im.thumbnail((800, 800), Image.Resampling.LANCZOS)
                im.save(full_path, "WEBP", quality=90, method=6)
                print(f"[downloaded] {bid}-full.webp")
            except Exception as e:
                print(f"[warn] Failed to download {bid}: {e}")

    # Regenerate all card thumbs (<id>.webp) at 320x320 Retina from <id>-full.webp
    manifest = {}
    for fname in sorted(os.listdir(BADGES_DIR)):
        if not fname.endswith("-full.webp"):
            continue
        bid = fname[: -len("-full.webp")]
        full_path = os.path.join(BADGES_DIR, fname)
        thumb_path = os.path.join(BADGES_DIR, f"{bid}.webp")

        with Image.open(full_path) as im:
            thumb = im.convert("RGBA")
            thumb.thumbnail((320, 320), Image.Resampling.LANCZOS)
            thumb.save(thumb_path, "WEBP", quality=85, method=6)

        with open(thumb_path, "rb") as tf:
            digest = hashlib.md5(tf.read()).hexdigest()[:8]
        manifest[bid] = digest

    with open(MANIFEST_PATH, "w", encoding="utf-8") as mf:
        json.dump(manifest, mf, indent=2, sort_keys=True)
        mf.write("\n")

    print(f"Synced {len(manifest)} Retina 320px badge thumbs and wrote {MANIFEST_PATH}")


if __name__ == "__main__":
    main()
