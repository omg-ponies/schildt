#!/usr/bin/env python3
"""Build mockup/index.html — a self-contained, LinkedIn-style preview of the headshot style —
and render it to mockup/desktop.png (1440 px wide) and mockup/phone.png (390 px wide).

    python build_mockup.py                        # manifest.json + raw/ + out/ (+ out/generated/)
    python build_mockup.py --feature jane-doe     # whose profile header to show (default: first in manifest)
    python build_mockup.py --samples samples      # add the pipeline test strip (sample images, not staff)
    python build_mockup.py --no-render            # HTML only
"""
from __future__ import annotations

import argparse
import base64
import glob
import html
import io
import json
import os
from pathlib import Path

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
FLAG_TEXT = {  # kept in sync with style.FLAG_TEXT (not imported, so this script stays light)
    "no_face": "no face detected (centre-cropped instead)",
    "multiple_faces": "more than one face in the photo",
    "low_res": "low-resolution source",
    "blurry": "soft / blurry source",
    "head_cut": "top of the head is cut off in the source",
    "smiling": "smiling (target is a neutral expression)",
    "mouth_open": "mouth open",
    "gaze_off": "not looking into the lens",
    "eyes_closed": "eyes closed",
    "head_turned": "head turned away from the camera",
    "head_tilted": "head tilted",
    "camera_angle": "camera well above or below eye level",
    "body_cut": "shoulders cut off in the source (edge pixels extended)",
}
VERDICT = {"ok": ("ok", "Matches the style"), "off-style": ("warn", "Usable · reshoot recommended"),
           "reshoot": ("bad", "Needs a new photo"), "error": ("bad", "Failed")}


def data_uri(path: Path, size: int, png: bool = False) -> str:
    im = ImageOps.exif_transpose(Image.open(path))
    if png:
        im = im.convert("RGBA")
    else:
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im)
        im = ImageOps.fit(im.convert("RGB"), (min(im.size),) * 2, Image.LANCZOS)
    im = im.resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    if png:
        im.save(buf, "PNG", optimize=True)
    else:
        im.save(buf, "JPEG", quality=86)
    return f"data:image/{'png' if png else 'jpeg'};base64,{base64.b64encode(buf.getvalue()).decode()}"


def first(*paths: Path) -> Path | None:
    return next((p for p in paths if p and p.exists()), None)


def raw_photo(folder: Path, slug: str) -> Path | None:
    return first(*(folder / f"{slug}{ext}" for ext in (".jpg", ".jpeg", ".png", ".webp")))


def initials(name: str) -> str:
    parts = [w for w in name.replace("-", " ").split() if w[:1].isalpha()]
    return ((parts[0][0] + parts[-1][0]) if len(parts) > 1 else name[:2]).upper()


def esc(s) -> str:
    return html.escape(str(s or ""))


def avatar(p: dict, cls: str) -> str:
    if p.get("styled"):
        return f'<img class="av {cls}" src="{p["styled"]}" alt="{esc(p["name"])}">'
    return f'<div class="av ph {cls}" title="No photo yet"><span>{esc(initials(p["name"]))}</span></div>'


def headline(p: dict) -> str:
    return esc(p.get("title") or "Admin.ai")


ICONS = {
    "Home": '<path d="M12 3 3 10v11h6v-6h6v6h6V10z"/>',
    "My Network": '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9" r="2.6"/><path d="M2.5 20c.6-4 3.3-6 6.5-6s5.9 2 6.5 6zM15.8 13.4c2.9.1 5 1.9 5.6 5.6h-4.5c-.2-2.2-.6-4-1.1-5.6z"/>',
    "Jobs": '<path d="M9 4h6a1 1 0 0 1 1 1v2h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4V5a1 1 0 0 1 1-1zm1 3h4V6h-4z"/>',
    "Messaging": '<path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/>',
    "Notifications": '<path d="M12 3a6 6 0 0 1 6 6v4l2 3H4l2-3V9a6 6 0 0 1 6-6zm-2.5 15h5a2.5 2.5 0 0 1-5 0z"/>',
}


def nav() -> str:
    items = "".join(f'<div class="ni{" on" if k == "My Network" else ""}"><svg viewBox="0 0 24 24">{v}</svg>'
                    f'<span>{k}</span></div>' for k, v in ICONS.items())
    return f"""<header class="nav"><div class="nav-in">
  <div class="logo" aria-hidden="true">A</div>
  <div class="search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="2"/></svg><span>Search</span></div>
  <nav class="navitems">{items}</nav>
</div></header>"""


def profile_card(p: dict) -> str:
    meta = "Admin.ai" + (f" · {esc(p['location'])}" if p.get("location") else "")
    return f"""<section class="card profile">
  <div class="banner"></div>
  <div class="pbody">
    {avatar(p, "xl")}
    <div class="prow">
      <div class="pinfo">
        <h1>{esc(p['name'])}</h1>
        <div class="headline">{headline(p)}</div>
        <div class="meta">{meta}</div>
        <div class="btns"><button class="pri">Connect</button><button class="sec">Message</button><button class="ter">More</button></div>
      </div>
      <div class="pco"><div class="colog">A</div><span>Admin.ai</span></div>
    </div>
  </div>
</section>"""


def rail(people: list, featured: dict) -> str:
    others = [p for p in people if p is not featured][:6]
    rows = "".join(f"""<div class="rrow">{avatar(p, "sm")}<div><b>{esc(p['name'])}</b>
      <div class="sub">{headline(p)}</div><button class="ter small">Connect</button></div></div>""" for p in others)
    return f'<aside class="rail"><section class="card pad"><h2>More from Admin.ai</h2>{rows}</section></aside>'


def people_card(people: list) -> str:
    cards = "".join(f"""<div class="pc"><div class="band"></div>{avatar(p, "md")}
      <div class="pcname">{esc(p['name'])}</div><div class="pctitle">{headline(p)}</div>
      <button class="ter small wide">Connect</button></div>""" for p in people)
    tabs = "".join(f'<span class="{"on" if t == "People" else ""}">{t}</span>'
                   for t in ("Home", "About", "Posts", "Jobs", "People"))
    return f"""<section class="card company">
  <div class="cohead"><div class="colog big">A</div><div><h2 class="coname">Admin.ai</h2>
    <div class="sub">{len(people)} employees on this page</div></div></div>
  <div class="tabs">{tabs}</div>
  <div class="pad"><h2>People</h2><div class="pgrid">{cards}</div></div>
</section>"""


def fig(src: str | None, caption: str, cls: str = "", empty: str = "") -> str:
    inner = f'<img src="{src}" alt="">' if src else f'<div class="empty">{esc(empty)}</div>'
    return f'<figure class="{cls}">{inner}<figcaption>{esc(caption)}</figcaption></figure>'


def review_row(p: dict, original_label: str) -> str:
    r = p.get("result") or {}
    cls, label = VERDICT.get(r.get("verdict"), ("", ""))
    notes = r.get("error") or "; ".join(FLAG_TEXT.get(f, f) for f in r.get("flags", [])) or "No issues found."
    gen = fig(p["generated"], "AI-generated concept", "ai") if p.get("generated") else \
        fig(None, "AI concept", "na", "not generated")
    return f"""<div class="rv">
  <div class="who"><b>{esc(p['name'])}</b>{f'<span class="chip {cls}">{label}</span>' if label else ''}
    <div class="notes">{esc(notes)}</div></div>
  <div class="strip">{fig(p['raw'], original_label)}<span class="arrow">→</span>{fig(p['styled'], 'Styled')}
    {fig(p['circle'], 'LinkedIn circle', 'circ')}{gen}</div>
</div>"""


def review_card(people: list, samples: list, curve_source: str) -> str:
    have = [p for p in people if p.get("styled")]
    waiting = [p for p in people if not p.get("styled")]
    rows = "".join(review_row(p, "Slack original") for p in have)
    out = [f"""<section class="card pad review">
  <h2>Pipeline review</h2>
  <p class="sub">Original Slack avatar → styled (same crop rules and the same tone curve for everyone: {esc(curve_source)}) →
  LinkedIn circle → optional AI concept. <b>{len(have)} of {len(people)}</b> team photos styled.</p>
  {rows}"""]
    if waiting:
        chips = "".join(f'<span class="wchip">{avatar(p, "xs")}{esc(p["name"])}</span>' for p in waiting)
        out.append(f"""<div class="waiting"><h3>Waiting for a photo ({len(waiting)})</h3>
  <p class="sub">Add <code>raw/&lt;firstname-lastname&gt;.jpg</code>, then run <code>python style.py --all raw/</code> and
  <code>python build_mockup.py</code>.</p><div class="wlist">{chips}</div></div>""")
    if samples:
        srows = "".join(review_row(p, "Sample input") for p in samples)
        out.append(f"""<div class="samples"><h3>Pipeline test · sample images, not team members</h3>
  <p class="sub">Inputs derived from NASA's public-domain portrait of astronaut Eileen Collins (bundled with
  scikit-image): as-is, re-exposed dim + tilted + colour cast, cropped too tight at low resolution, and a photo
  with no face. They show the crop, normalisation and tone curve, and what the report flags.</p>{srows}</div>""")
    out.append("</section>")
    return "\n".join(out)


CSS = """
:root{--bg:#F4F2EE;--card:#fff;--line:#E8E6E3;--ink:rgba(0,0,0,.9);--ink2:rgba(0,0,0,.6);--ink3:rgba(0,0,0,.45);
--blue:#0A66C2;--blue-d:#004182;--green:#057642;--amber:#915907;--red:#B24020}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.43 -apple-system,system-ui,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
h1,h2,h3{margin:0;font-weight:600}
h2{font-size:20px}
h3{font-size:16px}
button{font:inherit;cursor:pointer}
code{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;background:#F3F2EF;padding:1px 4px;border-radius:4px}
.nav{background:#fff;border-bottom:1px solid var(--line)}
.nav-in{max-width:1128px;margin:0 auto;height:52px;display:flex;align-items:center;gap:8px;padding:0 16px}
.logo{flex:none;width:34px;height:34px;border-radius:4px;background:#191919;color:#fff;display:grid;place-items:center;font-weight:700;font-size:18px}
.search{display:flex;align-items:center;gap:8px;width:280px;height:34px;padding:0 12px;border-radius:4px;background:#EDF3F8;color:var(--ink2)}
.search svg{width:16px;height:16px}
.navitems{margin-left:auto;display:flex;height:100%}
.ni{width:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:12px;color:var(--ink2);border-bottom:2px solid transparent}
.ni svg{width:24px;height:24px;fill:currentColor}
.ni.on{color:var(--ink);border-bottom-color:var(--ink)}
.mocknote{max-width:1128px;margin:12px auto 0;padding:0 16px;color:var(--ink3);font-size:12px}
.wrap{max-width:1128px;margin:0 auto;padding:12px 16px 48px}
.cols{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;align-items:start}
.card{background:var(--card);border-radius:8px;box-shadow:0 0 0 1px rgba(140,140,140,.2);margin-bottom:8px;overflow:hidden}
.pad{padding:20px 24px}
.sub{color:var(--ink2);font-size:14px}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.pri,.sec,.ter{border-radius:999px;font-weight:600;font-size:16px;padding:6px 16px;line-height:20px}
.pri{background:var(--blue);color:#fff;border:0}
.sec{background:#fff;color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue);border:0}
.ter{background:#fff;color:var(--ink2);box-shadow:inset 0 0 0 1px var(--ink2);border:0}
.small{font-size:14px;padding:4px 14px}
.wide{width:calc(100% - 24px);margin:auto 12px 12px}
.av{display:block;border-radius:50%;object-fit:cover;background:#E4E4E4}
.av.ph{display:grid;place-items:center;color:#6E6E6E;font-weight:600;background:#E4E4E4;user-select:none}
.xl{width:152px;height:152px;box-shadow:0 0 0 4px #fff;font-size:48px}
.md{width:104px;height:104px;box-shadow:0 0 0 2px #fff;font-size:32px}
.sm{width:48px;height:48px;font-size:16px;flex:none}
.xs{width:24px;height:24px;font-size:10px;flex:none}
.banner{height:201px;background:linear-gradient(180deg,#C7CACD 0%,#A9AEB3 100%)}
.pbody{padding:0 24px 24px}
.pbody>.av{margin-top:-112px;position:relative}
.prow{display:flex;justify-content:space-between;gap:24px;margin-top:12px}
.pinfo h1{font-size:24px;line-height:30px}
.headline{font-size:16px;margin-top:2px}
.meta{color:var(--ink2);margin-top:8px}
.pco{display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px;align-self:flex-start;margin-top:6px}
.colog{width:32px;height:32px;border-radius:4px;background:#191919;color:#fff;display:grid;place-items:center;font-weight:700}
.colog.big{width:72px;height:72px;font-size:34px;border-radius:6px}
.rail h2{font-size:16px;margin-bottom:12px}
.rrow{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
.rrow:first-of-type{border-top:0}
.rrow b{font-size:14px}
.rrow .sub{font-size:12px;margin-bottom:6px}
.company .cohead{display:flex;gap:16px;align-items:center;padding:24px 24px 12px}
.coname{font-size:24px}
.tabs{display:flex;gap:4px;padding:0 16px;border-bottom:1px solid var(--line);overflow-x:auto}
.tabs span{padding:12px 10px;font-weight:600;color:var(--ink2);border-bottom:2px solid transparent;white-space:nowrap}
.tabs span.on{color:#01754F;border-bottom-color:#01754F}
.company h2{margin-bottom:16px}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px}
.pc{display:flex;flex-direction:column;align-items:center;text-align:center;border:1px solid var(--line);border-radius:8px;overflow:hidden;min-height:272px}
.band{align-self:stretch;height:54px;background:#DADDE0}
.pc .av{margin-top:-40px}
.pcname{font-weight:600;font-size:16px;margin:10px 12px 2px;line-height:20px}
.pctitle{color:var(--ink2);font-size:14px;margin:0 12px 12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.review h2{margin-bottom:4px}
.review>.sub{margin:0 0 8px}
.rv{display:grid;grid-template-columns:220px minmax(0,1fr);gap:20px;padding:16px 0;border-top:1px solid var(--line)}
.who b{display:block;font-size:16px}
.chip{display:inline-block;margin-top:6px;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600}
.chip.ok{background:#E6F3EC;color:var(--green)}
.chip.warn{background:#FCF1E0;color:var(--amber)}
.chip.bad{background:#FBE9E4;color:var(--red)}
.notes{color:var(--ink2);font-size:13px;margin-top:6px}
.strip{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
figure{margin:0;width:160px}
figure img,figure .empty{display:block;width:160px;height:160px;border-radius:4px;object-fit:cover}
figure.circ img{border-radius:0}
figure .empty{display:grid;place-items:center;text-align:center;padding:4px;background:#F3F2EF;color:var(--ink3);font-size:12px;border:1px dashed #CFCDC9}
figcaption{font-size:12px;color:var(--ink2);margin-top:6px}
figure.ai figcaption{color:#7A3E00;font-weight:600}
figure.ai img{outline:2px solid #E7A33E;outline-offset:2px}
.arrow{color:var(--ink3);font-size:20px;margin-top:-18px}
.waiting,.samples{border-top:1px solid var(--line);padding-top:16px;margin-top:4px}
.waiting .sub,.samples>.sub{margin:4px 0 12px;max-width:760px}
.wlist{display:flex;flex-wrap:wrap;gap:8px}
.wchip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;background:#F3F2EF;font-size:13px}
.samples .rv:first-of-type{border-top:0}
@media (max-width:760px){
  .nav-in{gap:6px}
  .search{width:auto;flex:1}
  .search span{display:none}
  .navitems{display:none}
  .wrap{padding:8px 0 32px}
  .mocknote{padding:0 12px}
  .cols{grid-template-columns:1fr;gap:0}
  .card{border-radius:0}
  .pad{padding:16px}
  .banner{height:98px}
  .pbody{padding:0 16px 16px}
  .xl{width:112px;height:112px;font-size:36px}
  .pbody>.av{margin-top:-62px}
  .prow{flex-direction:column;gap:8px}
  .pco{order:-1}
  .pinfo h1{font-size:20px}
  .btns button{flex:1}
  .pgrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .pc{min-height:250px}
  .company .cohead{padding:16px 16px 8px}
  .colog.big{width:56px;height:56px;font-size:26px}
  .rv{grid-template-columns:1fr;gap:10px}
  .strip{gap:8px;flex-wrap:nowrap}
  .arrow{display:none}
  figure{width:auto;flex:1;min-width:0}
  figure img,figure .empty{width:100%;height:auto;aspect-ratio:1}
}
"""


def build(manifest: Path, raw: Path, out: Path, mockup: Path, feature: str | None, samples: Path | None) -> Path:
    man = json.loads(manifest.read_text())
    report = json.loads((out / "report.json").read_text()) if (out / "report.json").exists() else {}
    results = {r["name"]: r for r in report.get("results", [])}
    people = []
    for m in man["people"]:
        s = m["slug"]
        styled = first(out / f"{s}.jpg")
        p = dict(m)
        p.update(
            raw=data_uri(r, 320) if (r := raw_photo(raw, s)) else None,
            styled=data_uri(styled, 320) if styled else None,
            circle=data_uri(c, 320, png=True) if (c := first(out / "circle" / f"{s}.png")) else None,
            generated=data_uri(g, 320) if (g := first(out / "generated" / f"{s}.jpg")) else None,
            result=results.get(s))
        people.append(p)
    featured = next((p for p in people if p["slug"] == feature), people[0])

    sample_rows = []
    if samples:
        srep = json.loads((samples / "out" / "report.json").read_text())
        for r in srep["results"]:
            n = r["name"]
            sample_rows.append({
                "name": "Sample: " + n.lstrip("0123456789-").replace("-", " "),
                "raw": data_uri(raw_photo(samples / "raw", n), 320),
                "styled": data_uri(samples / "out" / f"{n}.jpg", 320),
                "circle": data_uri(samples / "out" / "circle" / f"{n}.png", 320, png=True),
                "generated": None, "result": r})

    curve_source = report.get("curve_source") or (srep.get("curve_source") if samples else None) or "default curve"
    doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin.ai headshot style</title><style>{CSS}</style></head>
<body>
{nav()}
<div class="mocknote">Mockup of the Admin.ai headshot style in a LinkedIn-like layout · not a real LinkedIn page</div>
<main class="wrap">
  <div class="cols"><div>{profile_card(featured)}</div>{rail(people, featured)}</div>
  {people_card(people)}
  {review_card(people, sample_rows, curve_source)}
</main>
</body></html>
"""
    mockup.mkdir(parents=True, exist_ok=True)
    path = mockup / "index.html"
    path.write_text(doc)
    return path


def render(page_path: Path, png: Path, width: int, scale: float) -> None:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        try:
            browser = pw.chromium.launch()
        except Exception:
            # fall back to any Chromium already on the machine (e.g. a pre-installed Playwright build)
            exe = os.environ.get("CHROMIUM") or next(iter(sorted(
                glob.glob("/opt/pw-browsers/chromium-*/chrome-linux/chrome") +
                glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome")),
                reverse=True)), None)
            if not exe:
                raise
            browser = pw.chromium.launch(executable_path=exe)
        page = browser.new_page(viewport={"width": width, "height": 900}, device_scale_factor=scale,
                                is_mobile=width < 600, has_touch=width < 600)
        page.goto(page_path.resolve().as_uri())
        page.wait_for_load_state("load")
        page.screenshot(path=str(png), full_page=True)
        browser.close()


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--manifest", type=Path, default=HERE / "manifest.json")
    ap.add_argument("--raw", type=Path, default=HERE / "raw")
    ap.add_argument("--out", type=Path, default=HERE / "out")
    ap.add_argument("--mockup", type=Path, default=HERE / "mockup")
    ap.add_argument("--feature", help="slug of the person in the profile header")
    ap.add_argument("--samples", type=Path, help="folder with raw/ and out/ from a pipeline test run")
    ap.add_argument("--no-render", action="store_true")
    ap.add_argument("--phone-scale", type=float, default=2, help="device pixel ratio for phone.png (default 2)")
    a = ap.parse_args()
    page = build(a.manifest, a.raw, a.out, a.mockup, a.feature, a.samples)
    print(f"wrote {page}")
    if not a.no_render:
        render(page, a.mockup / "desktop.png", 1440, 1)
        render(page, a.mockup / "phone.png", 390, a.phone_scale)
        print(f"wrote {a.mockup / 'desktop.png'} and {a.mockup / 'phone.png'}")


if __name__ == "__main__":
    main()
