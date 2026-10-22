# Admin.ai headshot style

One consistent photo style for the whole team: black and white, flat and matte, light-gray backdrop, tight head-and-shoulders crop, square (LinkedIn shows it as a circle). `style.py` applies it to any photo, the same way every time.

```
headshots/
  style.py          the style: photo in, styled 1024×1024 JPG + circle PNG out
  fetch_slack.py    pulls everyone's Slack avatar into raw/ and writes manifest.json
  generate.py       optional AI pass (gaze, expression, black crew neck), then style.py on top
  build_mockup.py   LinkedIn-style preview: mockup/index.html, desktop.png, phone.png
  manifest.json     who's on the team (name, title, Slack handle, avatar URL)
  raw/              source photos, named firstname-lastname.jpg
  ref/              optional reference.png the tone curve is calibrated to
  out/              styled results (+ out/circle/, out/cutout/, out/generated/, report.json)
  report.md         who was processed, who needs a new photo
  samples/          pipeline test images (not team members)
```

## Style your own photo

```bash
cd headshots
pip install -r requirements.txt        # Linux also needs: sudo apt install libegl1
python style.py ~/Pictures/me.jpg
```

That writes `me-styled.jpg` (1024×1024, upload this to LinkedIn) and `me-styled-circle.png` (circle-masked, for decks and the website) next to your photo, and prints anything the check flags (for example "smiling" or "low-resolution source"). On the first run the face model (~4 MB) and the background-removal model (~170 MB) are downloaded.

For the whole team:

```bash
python fetch_slack.py                  # needs SLACK_TOKEN with users:read; or drop photos into raw/ yourself
python style.py --all raw/             # -> out/<name>.jpg, out/circle/<name>.png, report.md
python generate.py                     # optional, needs OPENAI_API_KEY or GEMINI_API_KEY
python build_mockup.py                 # -> mockup/index.html, desktop.png, phone.png
```

`python fetch_slack.py --from-manifest` re-downloads the avatars already listed in `manifest.json` without a token. The avatar links are public CDN URLs on `avatars.slack-edge.com`.

## What the pipeline does

Every step is deterministic: the same photo always gives the same file.

1. **Face.** MediaPipe Face Landmarker finds the eyes, chin and face outline, plus expression and head pose for the report. The photo is rotated (up to 12°) so the eyes are level.
2. **Crop.** The eye line sits 40% from the top. Head height (top of the hair, from the cut-out mask, down to the chin) is 55% of the frame, and the head is centred. If no face is found, the photo is centre-cropped and flagged.
3. **Cut-out.** rembg (`u2net_human_seg`) separates the person from the background. The edges are cleaned with foreground estimation so the old background doesn't bleed into the hair. The backdrop is a fresh vertical gradient from `#F3F3F3` at the top to `#DADADA` at the bottom, up to 8 levels darker in the corners.
4. **Monochrome.** Channel mix of 0.50 R + 0.35 G + 0.15 B, which keeps skin smooth.
5. **Tone.**
   - A per-photo exposure normalisation (levels plus a partial gamma) brings every source into the same range. It is deliberately partial, so different skin tones stay different.
   - Then **one shared curve** is applied to everyone: black point lifted to `#181818`, white point pulled down to `#F2F2F2`, a flat toe, midtones lifted about 8 levels, contrast reduced and a soft shoulder. No sharpening, clarity or vignette.
   - If `ref/reference.png` exists, the curve is fitted so a normalised photo matches the reference subject's tones. The fit is cached in `ref/curve.json`.
6. **Grain.** Very light (σ ≈ 1.6 levels), seeded from the file name.
7. **Export.** A 1024×1024 JPG and a circle-masked PNG.

The constants at the top of `style.py` (`EYE_LINE`, `HEAD_FRAC`, `DEFAULT_CURVE`, `BG_*`, `GRAIN`) are the style. If you change them, change them for everyone and rerun `--all`.

`--model birefnet-portrait` gives finer hair edges, but it's a 1 GB model and takes about 30 s per photo on a laptop CPU.

## What the deterministic pass can't fix

It can't change where someone is looking, their expression, or their clothes. `report.md` flags each of these:

| Flag | Meaning |
|---|---|
| Needs a new photo | No face, more than one face, low resolution, blurry, or the top of the head is cut off |
| Usable · reshoot recommended | Smiling, mouth open, looking away, head turned or tilted, camera well above or below eye level, shoulders cut off |

`generate.py` sends each cut-out (`out/cutout/<name>.png`) to an image-edit model:

- It uses OpenAI `gpt-image-1` or Gemini `gemini-2.5-flash-image`, whichever key is set.
- It asks the model to re-render the person looking into the lens with a neutral face, a black crew neck and a gray seamless backdrop.
- It runs the result through `style.py`, so the tone curve matches, and saves it to `out/generated/<name>.jpg`.

The mockup labels these as **AI-generated concepts**. Check each one for likeness before anyone uses it. A real photo shot to the guide below is always the better fix.

## Shoot guide (new photos)

Five minutes, any phone.

- **Background:** a plain light-gray or off-white wall, with nothing behind your head. Stand about 1 m in front of it so it stays soft and shadow-free.
- **Light:** soft and from the front. Face a big window on an overcast day, or use daylight with the sun not directly on you. Avoid overhead office light, light from one side, and on-camera flash.
- **Camera:** at eye level, 1.5–2 m away, using the 2× lens rather than the wide one, so your nose doesn't look bigger. Have someone else take it, or prop the phone up and use the timer. Don't take a selfie at arm's length.
- **You:** look straight into the lens, with a neutral expression and mouth closed. Square your shoulders to the camera and keep your chin level. Keep hair off the face. If you wear glasses, tilt them down slightly to avoid glare.
- **Wear:** a plain black crew-neck t-shirt or sweater, with no logos, collars or patterns.
- **Framing:** shoot square, or leave room. Show your whole head with space above it, plus your shoulders. Don't crop the top of your head.
- **File:** full resolution (at least 1000 px across your head and shoulders). No portrait-mode blur, beauty filter or black-and-white filter, because the pipeline does the conversion. Name it `firstname-lastname.jpg` and put it in `raw/`, or run `python style.py` on it yourself.
