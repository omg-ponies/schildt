#!/usr/bin/env python3
"""Pull everyone's Slack avatar into raw/ and write manifest.json.

    SLACK_TOKEN=xoxb-... python fetch_slack.py     # users.list (scope users:read) -> manifest.json + raw/
    python fetch_slack.py --from-manifest          # just (re)download the photos already listed in manifest.json

Skips bots, deleted/deactivated accounts and guests. Avatar URLs are public CDN links, so
--from-manifest needs no token, only network access to avatars.slack-edge.com.
"""
from __future__ import annotations

import argparse
import io
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent


def slugify(name: str) -> str:
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-") or "unknown"


def slack(method: str, token: str, **params) -> dict:
    url = f"https://slack.com/api/{method}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    while True:
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                data = json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:                       # rate limited
                time.sleep(int(e.headers.get("Retry-After", "5")))
                continue
            raise
        if not data.get("ok"):
            sys.exit(f"Slack {method} failed: {data.get('error')}")
        return data


def list_people(token: str) -> tuple[list, list]:
    people, skipped, cursor = [], [], ""
    while True:
        data = slack("users.list", token, limit=200, cursor=cursor)
        for u in data["members"]:
            p = u.get("profile", {})
            name = p.get("real_name") or u.get("real_name") or u.get("name", "")
            reason = ("bot" if u.get("is_bot") or u.get("is_app_user") or u["id"] == "USLACKBOT"
                      else "deactivated" if u.get("deleted")
                      else "guest account" if u.get("is_restricted") or u.get("is_ultra_restricted")
                      else None)
            if reason:
                if reason != "bot":
                    skipped.append({"name": name, "handle": u.get("name"), "reason": reason})
                continue
            location = next((f.get("value") for f in (p.get("fields") or {}).values()
                             if "location" in str(f.get("label", "")).lower() and f.get("value")), None)
            people.append({
                "name": name,
                "display_name": p.get("display_name") or name,
                "title": p.get("title") or "",
                "location": location,
                "handle": u.get("name"),
                "slack_id": u["id"],
                "timezone": u.get("tz"),
                "source_url": p.get("image_original") or p.get("image_1024") or p.get("image_512"),
            })
        cursor = data.get("response_metadata", {}).get("next_cursor")
        if not cursor:
            return people, skipped


def assign_slugs(people: list) -> None:
    seen: set = set()
    for p in people:
        slug = slugify(p["name"])
        if slug in seen:
            slug = f"{slug}-{slugify(p['handle'] or p['slack_id'])}"
        seen.add(slug)
        p["slug"], p["photo"] = slug, f"raw/{slug}.jpg"


def download(people: list, raw: Path, force: bool) -> None:
    raw.mkdir(exist_ok=True)
    for p in people:
        dest = raw / f"{p['slug']}.jpg"
        if not p.get("source_url"):
            print(f"  {p['name']}: no photo on Slack")
            continue
        if dest.exists() and not force:
            continue
        try:
            with urllib.request.urlopen(p["source_url"], timeout=30) as r:
                im = Image.open(io.BytesIO(r.read()))
        except Exception as e:
            print(f"  {p['name']}: download failed ({e})")
            continue
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im)
        im.convert("RGB").save(dest, quality=95)
        print(f"  {dest}  {im.size[0]}x{im.size[1]}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from-manifest", action="store_true", help="download the photos listed in manifest.json")
    ap.add_argument("--manifest", type=Path, default=HERE / "manifest.json")
    ap.add_argument("--raw", type=Path, default=HERE / "raw")
    ap.add_argument("--force", action="store_true", help="re-download photos that already exist")
    a = ap.parse_args()

    if a.from_manifest:
        man = json.loads(a.manifest.read_text())
    else:
        token = os.environ.get("SLACK_TOKEN")
        if not token:
            sys.exit("Set SLACK_TOKEN (scope users:read), or use --from-manifest.")
        people, skipped = list_people(token)
        people.sort(key=lambda p: p["name"].lower())
        assign_slugs(people)
        man = {"source": "Slack users.list", "fetched": time.strftime("%Y-%m-%d"),
               "people": people, "skipped": skipped}
        a.manifest.write_text(json.dumps(man, indent=1, ensure_ascii=False) + "\n")
        print(f"{len(people)} people -> {a.manifest} ({len(skipped)} skipped)")
    download(man["people"], a.raw, a.force)


if __name__ == "__main__":
    main()
