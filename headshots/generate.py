#!/usr/bin/env python3
"""Optional generative pass: re-render each cut-out as a studio headshot, then apply the house style.

    OPENAI_API_KEY=... python generate.py            # every out/cutout/*.png
    GEMINI_API_KEY=... python generate.py out/cutout/jane-doe.png

Needs `python style.py --all raw/` first (it writes the cut-outs). Results go to
out/generated/<name>.jpg (+ circle/), already run through style.py so the tone curve matches;
the untouched model output is kept in out/generated/raw/. These are AI-generated concepts:
check every one for likeness before it goes anywhere.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path

import requests

import style

PROMPT = ("Re-render this exact person as a black-and-white studio headshot: looking straight into the "
          "camera, neutral expression, mouth closed, plain black crew-neck t-shirt, plain light-gray "
          "seamless backdrop, soft frontal light, flat matte tones, tight head-and-shoulders crop. "
          "Preserve identity, facial features, hair and skin exactly. Change nothing else.")
PROVIDERS = {"openai": ("OPENAI_API_KEY", "gpt-image-1"),
             "gemini": ("GEMINI_API_KEY", "gemini-2.5-flash-image")}


def openai_edit(png: bytes, key: str, model: str) -> bytes:
    data = {"model": model, "prompt": PROMPT, "size": "1024x1024", "quality": "high",
            "input_fidelity": "high", "n": "1"}
    for attempt in range(2):
        r = requests.post("https://api.openai.com/v1/images/edits",
                          headers={"Authorization": f"Bearer {key}"},
                          files={"image": ("cutout.png", png, "image/png")}, data=data, timeout=300)
        if r.status_code == 400 and "input_fidelity" in r.text and attempt == 0:
            data.pop("input_fidelity")             # model without that option
            continue
        r.raise_for_status()
        return base64.b64decode(r.json()["data"][0]["b64_json"])
    raise RuntimeError(r.text)


def gemini_edit(png: bytes, key: str, model: str) -> bytes:
    body = {"contents": [{"parts": [{"text": PROMPT},
                                    {"inline_data": {"mime_type": "image/png",
                                                     "data": base64.b64encode(png).decode()}}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "1:1"}}}
    r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                      headers={"x-goog-api-key": key}, json=body, timeout=300)
    r.raise_for_status()
    for part in r.json()["candidates"][0]["content"]["parts"]:
        blob = part.get("inlineData") or part.get("inline_data")
        if blob:
            return base64.b64decode(blob["data"])
    raise RuntimeError("no image in the response")


def pick_provider(name: str | None) -> tuple[str, str]:
    keys = {"openai": os.environ.get("OPENAI_API_KEY"),
            "gemini": os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")}
    for p in ([name] if name else list(PROVIDERS)):
        if keys.get(p):
            return p, keys[p]
    sys.exit("No image-edit API key found (OPENAI_API_KEY, GEMINI_API_KEY or GOOGLE_API_KEY); "
             "skipping the generative pass.")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cutouts", nargs="*", type=Path, help="cut-out PNGs (default: out/cutout/*.png)")
    ap.add_argument("--out", type=Path, default=Path("out"), help="output root (default: out/)")
    ap.add_argument("--provider", choices=list(PROVIDERS), help="force a provider")
    ap.add_argument("--model", help="override the provider's default model")
    ap.add_argument("--ref", type=Path, default=style.HERE / "ref" / "reference.png")
    a = ap.parse_args()

    provider, key = pick_provider(a.provider)
    model = a.model or PROVIDERS[provider][1]
    files = a.cutouts or sorted((a.out / "cutout").glob("*.png"))
    if not files:
        sys.exit(f"No cut-outs in {a.out}/cutout/ — run `python style.py --all raw/` first.")
    gen = a.out / "generated"
    (gen / "raw").mkdir(parents=True, exist_ok=True)
    meta_path = gen / "meta.json"
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
    curve, _ = style.load_curve(a.ref, style.DEFAULT_MODEL)
    edit = openai_edit if provider == "openai" else gemini_edit
    try:
        for f in files:
            name = f.stem
            t = time.time()
            try:
                img = edit(f.read_bytes(), key, model)
            except Exception as e:
                print(f"{name:32s} failed: {e}")
                continue
            raw = gen / "raw" / f"{name}.png"
            raw.write_bytes(img)
            r = style.style_file(raw, gen / f"{name}.jpg", gen / "circle" / f"{name}.png", curve, seed=name)
            meta[name] = {"provider": provider, "model": model, "prompt": PROMPT,
                          "created": time.strftime("%Y-%m-%d %H:%M"), "flags": r["flags"]}
            meta_path.write_text(json.dumps(meta, indent=1))
            print(f"{name:32s} {time.time() - t:5.1f}s  {style.describe(r['flags'])}")
    finally:
        style.close()


if __name__ == "__main__":
    main()
