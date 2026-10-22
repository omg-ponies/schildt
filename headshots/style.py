#!/usr/bin/env python3
"""Admin.ai headshot style: one deterministic black-and-white look for every team photo.

    python style.py photo.jpg          # writes photo-styled.jpg and photo-styled-circle.png next to it
    python style.py --all raw/         # batch: out/<name>.jpg, out/circle/<name>.png, out/report.json, report.md

Steps: find the face -> square crop on fixed proportions -> cut out the subject -> monochrome
channel mix -> exposure normalisation + ONE shared matte tone curve -> light-gray gradient
backdrop -> very light grain -> 1024 px JPG + circle PNG. See README.md for details.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import sys
import time
import urllib.request
from dataclasses import dataclass
from pathlib import Path

os.environ.setdefault("GLOG_minloglevel", "2")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import cv2  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageOps  # noqa: E402

HERE = Path(__file__).resolve().parent
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}

# --- the style -------------------------------------------------------------------------------
SIZE = 1024
EYE_LINE = 0.40          # eye line, fraction of the frame from the top
HEAD_FRAC = 0.55         # crown-to-chin height, fraction of the frame
MIX = np.array([0.50, 0.35, 0.15], np.float32)   # skin-friendly R/G/B monochrome mix
BG_TOP, BG_BOTTOM = 0xF3, 0xDA                    # backdrop gradient, 8-bit gray
BG_CORNER = 8.0          # how many levels darker the backdrop gets in the corners
GRAIN = 1.6              # grain standard deviation, 8-bit levels
FACE_TARGET = 0.66       # normalisation nudges the median face tone towards this (pre-curve)
NORMALISE_STRENGTH = 0.6 # 0 = leave exposure alone, 1 = force every face to FACE_TARGET
# The shared curve: normalised input (0..1) -> output level (0..255). Lifted black point
# (#181818), white point pulled down (#F2F2F2), flat toe, midtones lifted ~8 levels, soft
# shoulder, midtone slope < 1. Replaced by a curve fitted to ref/reference.png when that file exists.
DEFAULT_CURVE = [(0.00, 24.0), (0.10, 46.0), (0.25, 82.0), (0.50, 140.0),
                 (0.75, 194.0), (0.90, 224.0), (1.00, 242.0)]
NORM_RANGE = (0.03, 0.95)  # where a photo's darkest hair / brightest skin land before the curve

DEFAULT_MODEL = "u2net_human_seg"   # rembg model; "birefnet-portrait" is finer on hair, ~30x slower
LANDMARKER_URL = ("https://storage.googleapis.com/mediapipe-models/face_landmarker/"
                  "face_landmarker/float16/latest/face_landmarker.task")
FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
             400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54,
             103, 67, 109]

FLAG_TEXT = {
    # blocking: the source can't produce a good result
    "no_face": "no face detected (centre-cropped instead)",
    "multiple_faces": "more than one face in the photo",
    "low_res": "low-resolution source",
    "blurry": "soft / blurry source",
    "head_cut": "top of the head is cut off in the source",
    # off-style: usable, but doesn't match the look
    "smiling": "smiling (target is a neutral expression)",
    "mouth_open": "mouth open",
    "gaze_off": "not looking into the lens",
    "eyes_closed": "eyes closed",
    "head_turned": "head turned away from the camera",
    "head_tilted": "head tilted",
    "camera_angle": "camera well above or below eye level",
    "body_cut": "shoulders cut off in the source (edge pixels extended)",
}
BLOCKING = {"no_face", "multiple_faces", "low_res", "blurry", "head_cut"}


# --- face analysis ---------------------------------------------------------------------------
@dataclass
class Face:
    eye_a: np.ndarray        # iris centre, image-left eye (x, y) in source pixels
    eye_b: np.ndarray        # iris centre, image-right eye
    chin: np.ndarray
    brow: np.ndarray         # top of the forehead (landmark 10)
    cheek_a: np.ndarray
    cheek_b: np.ndarray
    oval: np.ndarray         # face outline, (N, 2)
    blend: dict
    yaw: float
    pitch: float
    lip_gap: float           # inner-lip gap / eye-to-chin distance
    count: int               # faces of comparable size in the photo


_landmarker = None


def _get_landmarker():
    global _landmarker
    if _landmarker is None:
        from mediapipe.tasks.python import BaseOptions, vision
        path = HERE / "models" / "face_landmarker.task"
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            print("downloading face landmarker model ...", file=sys.stderr)
            urllib.request.urlretrieve(LANDMARKER_URL, path)
        opts = vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(path)), num_faces=4,
            min_face_detection_confidence=0.5, output_face_blendshapes=True,
            output_facial_transformation_matrixes=True)
        _landmarker = vision.FaceLandmarker.create_from_options(opts)
    return _landmarker


def close() -> None:
    """Release the face model while the interpreter is still up (avoids noise at exit)."""
    global _landmarker
    if _landmarker is not None:
        _landmarker.close()
        _landmarker = None


def detect_face(rgb: np.ndarray) -> Face | None:
    import mediapipe as mp
    lm = _get_landmarker()
    H, W = rgb.shape[:2]
    # Whole photo first; then zoomed windows in case the face is small in a large photo.
    windows = [(0, 0, W, H)]
    for f in (0.6, 0.4):
        w, h = int(W * f), int(H * f)
        for cy in (0.4, 0.55):
            windows.append((int((W - w) / 2), int(np.clip(H * cy - h / 2, 0, H - h)), w, h))
    for x0, y0, w, h in windows:
        crop = rgb[y0:y0 + h, x0:x0 + w]
        s = min(1.0, 1024 / max(w, h))
        if s < 1:
            crop = cv2.resize(crop, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
        res = lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(crop)))
        if not res.face_landmarks:
            continue
        pts = [np.array([[p.x * w + x0, p.y * h + y0] for p in f], np.float32) for f in res.face_landmarks]
        sizes = [np.ptp(p[:, 1]) for p in pts]
        i = int(np.argmax(sizes))
        P = pts[i]
        blend = {c.category_name: float(c.score) for c in res.face_blendshapes[i]}
        R = np.array(res.facial_transformation_matrixes[i])[:3, :3]
        e2c = float(np.linalg.norm(P[152] - (P[468] + P[473]) / 2)) or 1.0
        return Face(
            eye_a=P[468], eye_b=P[473], chin=P[152], brow=P[10], cheek_a=P[234], cheek_b=P[454],
            oval=P[FACE_OVAL], blend=blend,
            yaw=math.degrees(math.asin(float(np.clip(-R[2, 0], -1, 1)))),
            pitch=math.degrees(math.atan2(R[2, 1], R[2, 2])),
            lip_gap=float(np.linalg.norm(P[14] - P[13])) / e2c,
            count=sum(s > 0.35 * sizes[i] for s in sizes))
    return None


# --- background removal ----------------------------------------------------------------------
_sessions: dict = {}


def subject_alpha(rgb: np.ndarray, model: str) -> np.ndarray:
    from rembg import new_session, remove
    if model not in _sessions:
        _sessions[model] = new_session(model)
    H, W = rgb.shape[:2]
    s = min(1.0, 1600 / max(H, W))
    small = rgb if s == 1 else cv2.resize(rgb, (round(W * s), round(H * s)), interpolation=cv2.INTER_AREA)
    a = remove(Image.fromarray(small), session=_sessions[model], only_mask=True)
    a = np.asarray(a, np.float32) / 255
    return a if s == 1 else cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)


def crown_y(alpha: np.ndarray, face: Face) -> float | None:
    """Highest point of the hair above the face, from the cut-out mask (None if not found)."""
    n, labels = cv2.connectedComponents((alpha > 0.5).astype(np.uint8))
    bx, by = int(face.brow[0]), int(face.brow[1])
    lab = labels[min(max(by, 0), alpha.shape[0] - 1), min(max(bx, 0), alpha.shape[1] - 1)]
    if lab == 0:
        return None
    x0, x1 = sorted((face.cheek_a[0], face.cheek_b[0]))
    pad = (x1 - x0) * 0.2
    x0, x1 = int(max(0, x0 + pad)), int(min(alpha.shape[1], x1 - pad))
    region = labels[:max(by, 1), x0:x1] == lab
    hit = region.any(axis=0)
    if x1 <= x0 or hit.mean() < 0.5:
        return None
    tops = region.argmax(axis=0)[hit]
    return float(np.percentile(tops, 10))


# --- geometry --------------------------------------------------------------------------------
def crop_transform(face: Face | None, alpha: np.ndarray, shape) -> tuple[np.ndarray, dict]:
    """2x3 affine matrix mapping source pixels onto the SIZE x SIZE frame, plus measurements."""
    H, W = shape[:2]
    info: dict = {}
    if face is None:
        S = float(min(W, H))
        M = np.array([[SIZE / S, 0, -(W - S) / 2 * SIZE / S],
                      [0, SIZE / S, -(H - S) / 2 * SIZE / S]], np.float64)
        return M, {"frame_px": S, "roll": 0.0}
    mid = (face.eye_a + face.eye_b) / 2
    d = face.eye_b - face.eye_a
    roll = math.degrees(math.atan2(d[1], d[0]))
    theta = math.radians(np.clip(roll, -12, 12))
    c, s = math.cos(theta), math.sin(theta)
    Rm = np.array([[c, s], [-s, c]])              # rotates by -theta: levels the eyes

    def rot(p):
        return Rm @ (np.asarray(p, np.float64) - mid)

    E = rot(face.chin)[1]                         # eye line to chin
    cy = crown_y(alpha, face)
    info["crown_found"] = cy is not None
    info["head_cut"] = cy is not None and cy <= 2
    if cy is not None:
        crown = rot([(face.cheek_a[0] + face.cheek_b[0]) / 2, cy])[1]
        d_crown = float(np.clip(-crown, 0.9 * E, 1.45 * E))
    else:
        d_crown = 1.05 * E
    S = (d_crown + E) / HEAD_FRAC                 # frame side in source pixels
    cx = (rot(face.cheek_a)[0] + rot(face.cheek_b)[0]) / 2
    left, top = cx - S / 2, -EYE_LINE * S
    k = SIZE / S
    A = k * Rm
    b = -A @ mid - k * np.array([left, top])
    info.update(frame_px=S, roll=roll, eye_to_chin_px=E)
    return np.hstack([A, b[:, None]]), info


def warp(img: np.ndarray, M: np.ndarray, top_transparent: bool = False) -> np.ndarray:
    """Warp onto the frame. Past the sides and bottom of the source the edge pixels are
    extended, so cut-off shoulders continue; with top_transparent the area above the
    source is left empty (used for the alpha mask)."""
    M = M.copy()
    k = math.hypot(M[0, 0], M[0, 1])
    if k < 0.9:                                    # big reduction: area-resample first
        f = k / 0.9
        img = cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
        M[:, :2] /= f
    if top_transparent:
        pad = int(np.ceil(max(0.0, -(np.linalg.inv(np.vstack([M, [0, 0, 1]])) @
                                     np.array([[0, SIZE, 0, SIZE], [0, 0, SIZE, SIZE], [1, 1, 1, 1]]))[1].min()))) + 4
        img = cv2.copyMakeBorder(img, pad, 0, 0, 0, cv2.BORDER_CONSTANT, value=0)
        M[:, 2] -= M[:, 1] * pad
    flags = cv2.INTER_CUBIC if k > 1 else cv2.INTER_LINEAR
    return cv2.warpAffine(img, M, (SIZE, SIZE), flags=flags, borderMode=cv2.BORDER_REPLICATE)


def source_extent(M: np.ndarray, shape) -> dict:
    """How far the frame reaches beyond the source photo on each side, as a fraction of the frame."""
    Minv = np.linalg.inv(np.vstack([M, [0, 0, 1]]))
    corners = Minv @ np.array([[0, SIZE, 0, SIZE], [0, 0, SIZE, SIZE], [1, 1, 1, 1]])
    S = SIZE / math.hypot(M[0, 0], M[0, 1])
    H, W = shape[:2]
    return {"top": max(0.0, -corners[1].min()) / S, "bottom": max(0.0, corners[1].max() - H) / S,
            "left": max(0.0, -corners[0].min()) / S, "right": max(0.0, corners[0].max() - W) / S}


def transform_points(M: np.ndarray, pts: np.ndarray) -> np.ndarray:
    return pts @ M[:, :2].T + M[:, 2]


# --- tone ------------------------------------------------------------------------------------
def make_curve(points) -> np.ndarray:
    """4096-entry lookup table, monotone cubic through the control points."""
    from scipy.interpolate import PchipInterpolator
    x, y = np.array(points, np.float64).T
    return PchipInterpolator(x, y)(np.linspace(0, 1, 4096)).astype(np.float32)


def apply_curve(lut: np.ndarray, x: np.ndarray) -> np.ndarray:
    return lut[np.clip(np.rint(x * 4095), 0, 4095).astype(np.int32)]


def soft_clip(x: np.ndarray, lo_knee: float = 0.05, hi_knee: float = 0.92) -> np.ndarray:
    """Roll values outside [0, 1] smoothly into range, so nothing clips hard."""
    x = x.copy()
    hi = x > hi_knee
    x[hi] = hi_knee + (1 - hi_knee) * np.tanh((x[hi] - hi_knee) / (1 - hi_knee))
    lo = x < lo_knee
    x[lo] = lo_knee - lo_knee * np.tanh((lo_knee - x[lo]) / lo_knee)
    return x


def normalise(L: np.ndarray, head: np.ndarray, face: np.ndarray) -> tuple[np.ndarray, dict]:
    """Per-photo exposure normalisation (levels + partial gamma) ahead of the shared curve.
    Deliberately partial so different skin tones stay different."""
    lo = float(np.percentile(L[head], 1)) if head.any() else float(L.min())
    hi = float(np.percentile(L[face], 99.5)) if face.any() else float(np.percentile(L, 99.5))
    if hi - lo < 0.55:                             # cap the stretch at ~1.8x
        m = (hi + lo) / 2
        lo, hi = m - 0.275, m + 0.275
    x = NORM_RANGE[0] + (NORM_RANGE[1] - NORM_RANGE[0]) * soft_clip((L - lo) / (hi - lo))
    med = float(np.median(x[face])) if face.any() else float(np.median(x[head])) if head.any() else 0.5
    med = min(max(med, 0.05), 0.95)
    g = math.exp(NORMALISE_STRENGTH * math.log(math.log(FACE_TARGET) / math.log(med)))
    g = min(max(g, 0.7), 1.45)
    return np.power(x, g), {"black_in": round(lo, 3), "white_in": round(hi, 3), "gamma": round(g, 3)}


def backdrop() -> np.ndarray:
    t = np.linspace(0, 1, SIZE, dtype=np.float32)[:, None]
    u = np.linspace(-1, 1, SIZE, dtype=np.float32)
    r2 = (u[None, :] ** 2 + u[:, None] ** 2) / 2  # 0 at the centre, 1 in the corners
    return BG_TOP + (BG_BOTTOM - BG_TOP) * t - BG_CORNER * r2 ** 1.5


def grain(seed: str) -> np.ndarray:
    rng = np.random.default_rng(int(hashlib.sha256(seed.encode()).hexdigest()[:16], 16))
    n = cv2.GaussianBlur(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (0, 0), 0.6)
    return n * (GRAIN / n.std())


def circle_mask() -> np.ndarray:
    big = SIZE * 4
    yy, xx = np.ogrid[:big, :big]
    m = (((xx + 0.5 - big / 2) ** 2 + (yy + 0.5 - big / 2) ** 2) <= (big / 2) ** 2).astype(np.float32)
    return cv2.resize(m, (SIZE, SIZE), interpolation=cv2.INTER_AREA)


# --- pipeline --------------------------------------------------------------------------------
def load_rgb(path: Path) -> np.ndarray:
    im = ImageOps.exif_transpose(Image.open(path))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        flat = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(flat, im)
    return np.asarray(im.convert("RGB"))


def prepare(rgb: np.ndarray, model: str):
    """Shared front half of the pipeline: face, cut-out, crop, monochrome, normalisation."""
    face = detect_face(rgb)
    alpha_src = subject_alpha(rgb, model)
    M, geo = crop_transform(face, alpha_src, rgb.shape)
    img = warp(rgb.astype(np.float32) / 255, M)
    alpha = np.clip(warp(alpha_src, M, top_transparent=True), 0, 1)
    alpha = np.clip((alpha - 0.03) / 0.94, 0, 1)

    # keep the subject blob only (drops stray bits of background the matting picked up)
    yy, xx = np.mgrid[:SIZE, :SIZE]
    n, labels = cv2.connectedComponents((alpha > 0.5).astype(np.uint8))
    if n > 2:
        if face is not None:
            fx, fy = transform_points(M, ((face.eye_a + face.eye_b) / 2)[None])[0]
            keep = labels[int(np.clip(fy, 0, SIZE - 1)), int(np.clip(fx, 0, SIZE - 1))]
        else:
            keep = 0
        if keep == 0:
            keep = 1 + int(np.argmax(np.bincount(labels.ravel())[1:]))
        alpha *= cv2.dilate((labels == keep).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)

    face_mask = np.zeros((SIZE, SIZE), np.uint8)
    head = alpha > 0.9
    if face is not None:
        oval = transform_points(M, face.oval)
        cv2.fillPoly(face_mask, [np.rint(oval).astype(np.int32)], 1)
        face_mask = cv2.erode(face_mask, np.ones((9, 9), np.uint8))
        chin_y = transform_points(M, face.chin[None])[0, 1]
        head &= yy < chin_y + 0.1 * (chin_y - EYE_LINE * SIZE)
    face_mask = face_mask.astype(bool) & (alpha > 0.5)
    return face, M, geo, img, alpha, head, face_mask


def style_image(rgb: np.ndarray, curve_lut: np.ndarray, model: str = DEFAULT_MODEL,
                seed: str = "", cutout_path: Path | None = None):
    """Returns (styled uint8 SIZE x SIZE, measurements dict)."""
    from pymatting import estimate_foreground_ml
    face, M, geo, img, alpha, head, face_mask = prepare(rgb, model)

    fg = estimate_foreground_ml(img.astype(np.float64), alpha.astype(np.float64)).astype(np.float32)
    if cutout_path is not None:                    # colour cut-out for the optional generative pass
        cut = fg * alpha[..., None] + (0xE6 / 255) * (1 - alpha[..., None])
        cutout_path.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(np.uint8(np.clip(cut * 255 + 0.5, 0, 255))).save(cutout_path)

    L = np.clip(fg @ MIX, 0, 1)
    x, norm = normalise(L, head, face_mask)
    subject = apply_curve(curve_lut, x)
    out = alpha * subject + (1 - alpha) * backdrop() + grain(seed or "admin.ai")
    styled = np.uint8(np.clip(np.rint(out), 0, 255))

    sharp = None
    if face_mask.any():
        lap = cv2.Laplacian(np.float32(L * 255), cv2.CV_32F)
        sharp = float(lap[face_mask].var())
    meas = assess(face, geo, source_extent(M, rgb.shape), alpha_edges(rgb.shape, M, alpha), sharp)
    meas["normalisation"] = norm
    if face_mask.any():
        meas["face_tone"] = [int(v) for v in np.percentile(styled[face_mask], [5, 50, 95])]
    meas["source_size"] = [int(rgb.shape[1]), int(rgb.shape[0])]
    return styled, meas


def alpha_edges(shape, M, alpha) -> dict:
    """Is the subject touching the bottom / sides of the source (i.e. cut off by the frame)?"""
    H, W = shape[:2]
    Minv = np.linalg.inv(np.vstack([M, [0, 0, 1]]))[:2]
    pts = transform_points(Minv, np.array(np.meshgrid(np.arange(0, SIZE, 8), np.arange(0, SIZE, 8))).reshape(2, -1).T)
    a = alpha[::8, ::8].ravel()
    near_bottom = pts[:, 1] > H - 3
    near_side = (pts[:, 0] < 3) | (pts[:, 0] > W - 3)
    lower = pts[:, 1] > H * 0.5
    return {"bottom": float(a[near_bottom].mean()) if near_bottom.any() else 0.0,
            "side": float(a[near_side & lower].mean()) if (near_side & lower).any() else 0.0}


def assess(face: Face | None, geo: dict, ext: dict, edges: dict, sharp: float | None) -> dict:
    flags = []
    m: dict = {"frame_px": round(geo["frame_px"]), "upscale": round(SIZE / geo["frame_px"], 2)}
    if face is None:
        flags.append("no_face")
    else:
        b = face.blend
        smile = (b.get("mouthSmileLeft", 0) + b.get("mouthSmileRight", 0)) / 2
        gaze = max(b.get(f"eyeLook{d}{s}", 0) for d in ("In", "Out", "Up", "Down") for s in ("Left", "Right"))
        blink = (b.get("eyeBlinkLeft", 0) + b.get("eyeBlinkRight", 0)) / 2
        m.update(smile=round(smile, 2), jaw_open=round(b.get("jawOpen", 0), 2), lip_gap=round(face.lip_gap, 3),
                 gaze=round(gaze, 2), blink=round(blink, 2), yaw=round(face.yaw, 1),
                 pitch=round(face.pitch, 1), roll=round(geo["roll"], 1),
                 sharpness=None if sharp is None else round(sharp, 1))
        if face.count > 1:
            flags.append("multiple_faces")
        if geo.get("head_cut"):
            flags.append("head_cut")
        if smile > 0.45:
            flags.append("smiling")
        if b.get("jawOpen", 0) > 0.18 or face.lip_gap > 0.06:
            flags.append("mouth_open")
        if blink > 0.55:
            flags.append("eyes_closed")
        elif gaze > 0.5:
            flags.append("gaze_off")
        if abs(face.yaw) > 14:
            flags.append("head_turned")
        if abs(geo["roll"]) > 10:
            flags.append("head_tilted")
        if abs(face.pitch) > 22:
            flags.append("camera_angle")
        if sharp is not None and sharp < 12:
            flags.append("blurry")
    if geo["frame_px"] < 380:
        flags.append("low_res")
    if (ext["bottom"] > 0.03 and edges["bottom"] > 0.3) or (max(ext["left"], ext["right"]) > 0.03 and edges["side"] > 0.3):
        flags.append("body_cut")
    m["flags"] = flags
    m["verdict"] = ("reshoot" if any(f in BLOCKING for f in flags)
                    else "off-style" if flags else "ok")
    return m


# --- reference calibration -------------------------------------------------------------------
def calibrate(ref: Path, model: str) -> list:
    """Fit the shared curve so a normalised photo lands on the reference's subject tones."""
    rgb = load_rgb(ref)
    face, M, geo, img, alpha, head, face_mask = prepare(rgb, model)
    L = np.clip(img @ MIX, 0, 1)
    x, _ = normalise(L, head, face_mask)
    sel = alpha > 0.95
    if face is None or sel.sum() < 1000:
        print(f"warning: couldn't find a subject in {ref}; using the default curve", file=sys.stderr)
        return DEFAULT_CURVE
    qs = [0.005, 0.02, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.98, 0.995]
    xq, yq = np.quantile(x[sel], qs), np.quantile(L[sel] * 255, qs)
    pts: list = []
    for a, b in zip(xq, yq):
        if pts and a - pts[-1][0] < 0.015:
            continue
        pts.append([float(a), float(max(b, pts[-1][1] if pts else 0))])
    if len(pts) < 3:
        return DEFAULT_CURVE
    # extend to 0 and 1 along the end slopes (kept gentle so the ends stay matte)
    s0 = max((pts[1][1] - pts[0][1]) / (pts[1][0] - pts[0][0]), 40.0)
    s1 = max((pts[-1][1] - pts[-2][1]) / (pts[-1][0] - pts[-2][0]), 40.0)
    y0 = max(0.0, pts[0][1] - s0 * pts[0][0])
    y1 = min(255.0, pts[-1][1] + s1 * (1 - pts[-1][0]))
    pts = ([[0.0, y0]] if pts[0][0] > 0.005 else []) + pts + ([[1.0, y1]] if pts[-1][0] < 0.995 else [])
    return [(round(a, 4), round(b, 2)) for a, b in pts]


def load_curve(ref: Path | None, model: str) -> tuple[list, str]:
    if ref is None or not ref.exists():
        return DEFAULT_CURVE, "default"
    digest = hashlib.sha256(ref.read_bytes()).hexdigest()
    cache = ref.with_name("curve.json")
    if cache.exists():
        c = json.loads(cache.read_text())
        if c.get("sha256") == digest and c.get("model") == model:
            return [tuple(p) for p in c["points"]], f"calibrated from {ref.name}"
    points = calibrate(ref, model)
    cache.write_text(json.dumps({"reference": ref.name, "sha256": digest, "model": model,
                                 "points": points}, indent=1))
    return points, f"calibrated from {ref.name}"


# --- outputs ---------------------------------------------------------------------------------
def save_outputs(styled: np.ndarray, jpg: Path, png: Path) -> None:
    jpg.parent.mkdir(parents=True, exist_ok=True)
    png.parent.mkdir(parents=True, exist_ok=True)
    rgb = Image.fromarray(np.dstack([styled] * 3))
    rgb.save(jpg, quality=92, subsampling=0, optimize=True)
    a = np.uint8(np.rint(circle_mask() * 255))
    Image.fromarray(np.dstack([styled, styled, styled, a])).save(png, optimize=True)


def style_file(src: Path, jpg: Path, png: Path, curve: list, model: str = DEFAULT_MODEL,
               cutout: Path | None = None, seed: str | None = None) -> dict:
    styled, meas = style_image(load_rgb(src), make_curve(curve), model, seed or src.stem, cutout)
    save_outputs(styled, jpg, png)
    return meas


def describe(flags) -> str:
    return "; ".join(FLAG_TEXT[f] for f in flags) or "looks good"


def run_batch(folder: Path, out: Path, model: str, ref: Path | None, report: Path,
              manifest: Path | None) -> None:
    files = sorted(p for p in folder.iterdir() if p.suffix.lower() in EXTS and not p.name.startswith("."))
    curve, curve_src = load_curve(ref, model)
    (out / "circle").mkdir(parents=True, exist_ok=True)
    results = []
    for p in files:
        t = time.time()
        try:
            r = style_file(p, out / f"{p.stem}.jpg", out / "circle" / f"{p.stem}.png", curve, model,
                           cutout=out / "cutout" / f"{p.stem}.png")
        except Exception as e:  # keep going; the report lists it
            r = {"flags": [], "verdict": "error", "error": f"{type(e).__name__}: {e}"}
        r = {"name": p.stem, "source": str(p), **r}
        results.append(r)
        print(f"{p.stem:32s} {r['verdict']:9s} {time.time() - t:5.1f}s  "
              f"{r.get('error') or describe(r['flags'])}")
    (out / "report.json").write_text(json.dumps(
        {"curve": curve, "curve_source": curve_src, "model": model, "results": results}, indent=1,
        ensure_ascii=False))
    write_report(results, curve_src, model, report, manifest, folder)
    print(f"\n{len(results)} photo(s) -> {out}/   report -> {report}")


def write_report(results: list, curve_src: str, model: str, path: Path, manifest: Path | None,
                 folder: Path) -> None:
    people, skipped = {}, []
    if manifest and manifest.exists():
        man = json.loads(manifest.read_text())
        people = {p["slug"]: p for p in man.get("people", [])}
        skipped = man.get("skipped", [])

    def who(name):
        p = people.get(name)
        return p["name"] if p else name

    by = {r["name"]: r for r in results}
    missing = [p for s, p in people.items() if s not in by]
    lines = ["# Headshot report", "",
             f"Generated {time.strftime('%Y-%m-%d %H:%M')} by `style.py --all {folder}`. "
             f"Tone curve: {curve_src}. Cut-out model: `{model}`.", ""]
    n_ok = sum(r["verdict"] == "ok" for r in results)
    lines += [f"**{len(results)} processed** · {n_ok} match the style · "
              f"{sum(r['verdict'] == 'off-style' for r in results)} usable but off-style · "
              f"{sum(r['verdict'] in ('reshoot', 'error') for r in results)} need a new photo"
              + (f" · {len(missing)} with no photo yet" if people else ""), ""]

    def section(title, rows, note=""):
        lines.append(f"## {title}")
        lines.append("")
        if note:
            lines.extend([note, ""])
        lines.extend(rows or ["_None._"])
        lines.append("")

    section("No face detected", [f"- **{who(r['name'])}** — centre-cropped; check the framing by hand"
                                 for r in results if "no_face" in r["flags"]])
    poor = [r for r in results if set(r["flags"]) & (BLOCKING - {"no_face"}) or r["verdict"] == "error"]
    section("Poor source photo", [f"- **{who(r['name'])}** — {r.get('error') or describe([f for f in r['flags'] if f in BLOCKING])}"
                                  f" (frame was {r.get('frame_px', '?')} px of source, upscaled {r.get('upscale', '?')}x)"
                                  for r in poor])
    section("Needs a reshoot", [f"- **{who(r['name'])}** — {r.get('error') or describe(r['flags'])}"
                                for r in results if r["verdict"] in ("reshoot", "error")],
            "The source can't produce a good result; ask for a new photo (see the shoot guide in README.md).")
    section("Reshoot recommended to match the style",
            [f"- **{who(r['name'])}** — {describe(r['flags'])}" for r in results if r["verdict"] == "off-style"],
            "Usable as-is, but expression, gaze, pose or clothing can't be fixed by the deterministic pass. "
            "A new photo (or the optional generative pass) brings these in line.")
    if people:
        section("No photo yet", [f"- **{p['name']}** (@{p.get('handle', '')}) — expected `{folder}/{p['slug']}.jpg`"
                                 for p in missing])
    if skipped:
        section("Skipped Slack accounts", [f"- {s['name']} — {s['reason']}" for s in skipped])

    lines += ["## All processed photos", "", "| Person | Verdict | Notes | Frame px | Upscale |",
              "|---|---|---|---:|---:|"]
    for r in results:
        lines.append(f"| {who(r['name'])} | {r['verdict']} | {r.get('error') or describe(r['flags'])} | "
                     f"{r.get('frame_px', '')} | {r.get('upscale', '')} |")
    if not results:
        lines.append("| _no photos in the folder_ | | | | |")
    path.write_text("\n".join(lines) + "\n")


def main(argv=None) -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photos", nargs="*", type=Path, help="photo(s) to style; output is written next to each")
    ap.add_argument("--all", type=Path, metavar="FOLDER", help="batch-process every photo in FOLDER")
    ap.add_argument("--out", type=Path, default=Path("out"), help="batch output folder (default: out/)")
    ap.add_argument("--report", type=Path, default=Path("report.md"), help="batch report (default: report.md)")
    ap.add_argument("--manifest", type=Path, help="manifest.json from fetch_slack.py (default: next to FOLDER)")
    ap.add_argument("--ref", type=Path, default=HERE / "ref" / "reference.png",
                    help="reference image the tone curve is calibrated to, if it exists")
    ap.add_argument("--model", default=DEFAULT_MODEL, help=f"rembg model (default: {DEFAULT_MODEL})")
    a = ap.parse_args(argv)
    if not a.all and not a.photos:
        ap.error("give a photo, or --all FOLDER")

    try:
        if a.all:
            manifest = a.manifest or a.all.resolve().parent / "manifest.json"
            run_batch(a.all, a.out, a.model, a.ref, a.report, manifest)
        if a.photos:
            curve, _ = load_curve(a.ref, a.model)
            for p in a.photos:
                jpg, png = p.with_name(p.stem + "-styled.jpg"), p.with_name(p.stem + "-styled-circle.png")
                r = style_file(p, jpg, png, curve, a.model)
                print(f"{jpg}  [{r['verdict']}] {describe(r['flags'])}")
    finally:
        close()


if __name__ == "__main__":
    main()
