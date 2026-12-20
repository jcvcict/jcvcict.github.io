"""Export synchronized, short demonstrations from existing A16 pipeline outputs.

Only public display data is exported. Coordinates come from 05_estado,
camera poses from 02_calibracion and overlays from 04_percepcion.
"""
import argparse
import json
import math
from fractions import Fraction
from pathlib import Path

import av
import numpy as np
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(r"E:\TFM-datos\sports_slam\partidos")
CASES = [
    ("hudl_4600528", "HUDL · 4600528", "Panorámica virtual", None),
    ("yt_VqOS5HOs32Y", "YouTube · VqOS5HOs32Y", "Cámara a mano", "https://www.youtube.com/watch?v=VqOS5HOs32Y"),
    ("yt_XJnpJRaVjwY", "YouTube · XJnpJRaVjwY", "Cámara a mano", "https://www.youtube.com/watch?v=XJnpJRaVjwY"),
]


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")


def rows(path):
    with path.open(encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def choose(states):
    # Prefer continuous camera estimates and visible players, with ball evidence.
    scores = []
    for row in states:
        count = sum(p.get("grupo") in (1, 2) for p in row.get("jugadores", []))
        camera = {"ok": 1, "degradado": .35}.get(row.get("camara"), 0)
        scores.append(camera * min(count/16, 1) + (.2 if row.get("balon") else 0))
    window = 600
    start = max(range(0, len(states)-window+1, 30), key=lambda i: sum(scores[i:i+window]))
    return start


def camera_sample(t, cam, length, width):
    # OpenCV camera-to-world basis, expressed in the Three.js pitch frame.
    def basis(v):
        return [v[0], v[2], -v[1]]
    r = np.asarray(cam["R"], dtype=float)
    matrix = np.column_stack((basis(r[0]), basis(-r[1]), basis(-r[2])))
    quat = Rotation.from_matrix(matrix).as_quat()
    x, y, z = cam["C"]
    fov = math.degrees(2*math.atan(cam["H"]/(2*cam["f"])))
    return [round(t, 3), round(x-length/2, 4), round(z, 4), round(-(y-width/2), 4),
            *[round(v, 6) for v in quat], round(fov, 4)]


def measurements(base, start, states):
    sample = states[start:start+600:3]
    counts = [sum(p.get("grupo") in (1, 2) for p in r.get("jugadores", [])) for r in sample]
    field = json.loads((base/"03_campo"/"campo.json").read_text(encoding="utf-8"))
    return {"startFrame": start, "cameraOk": round(sum(r.get("camara")=="ok" for r in sample)/len(sample), 3),
            "ballAvailable": round(sum(bool(r.get("balon")) for r in sample)/len(sample), 3),
            "medianTracks": float(np.median(counts)),
            "dimensionsStatus": field.get("dimensiones", {}).get("estado")}


def export_case(source, case, label, camera_type, source_url):
    base = source/case/"gemelo"
    states = rows(base/"05_estado"/"estado.jsonl")
    cameras = {r["frame"]: r for r in rows(base/"02_calibracion"/"camaras.jsonl")}
    start = choose(states)
    length, width = states[start]["campo"]
    track, calibration, overlays = [], [], []
    ids = {}
    for i, row in enumerate(states[start:start+600:3]):
        t = i/10
        players = []
        for p in row.get("jugadores", []):
            if p.get("grupo") not in (1, 2) or not all(isinstance(p.get(k), (int, float)) for k in ("x", "y")):
                continue
            key = p.get("track") or p.get("pista")
            if not key:
                continue
            ident = ids.setdefault(key, len(ids))
            x, z = p["x"]-length/2, -(p["y"]-width/2)
            if abs(x) > length/2 or abs(z) > width/2:
                continue
            players.append([ident, p["grupo"]-1, round(x, 2), round(z, 2),
                            p.get("estado") == "observado"])
        ball = row.get("balon")
        b = None
        if ball and isinstance(ball.get("x"), (int, float)) and isinstance(ball.get("y"), (int, float)):
            x, z = ball["x"]-length/2, -(ball["y"]-width/2)
            if abs(x) <= length/2 and abs(z) <= width/2:
                b = [round(x, 2), round(z, 2), round(max(.11, ball.get("z") or .11), 2)]
        track.append([t, players, b])
        cam = (cameras.get(row["frame"]) or {}).get("camara")
        if cam and cam.get("R") and cam.get("C") and cam.get("f", 0) > 0:
            calibration.append(camera_sample(t, cam, length, width))
    # Image-space detections and poses are sampled from the actual perception output.
    perception = base/"04_percepcion"/"flujo.jsonl"
    with perception.open(encoding="utf-8") as f:
        for line in f:
            # Avoid decoding the very large unneeded records outside the excerpt.
            if len(overlays) >= 100:
                break
            import re
            m = re.search(r'"f"\s*:\s*(\d+)', line[:100])
            if not m:
                continue
            frame = int(m.group(1))
            if frame < start or frame >= start+600 or (frame-start) % 6:
                continue
            d = json.loads(line)
            boxes = []
            for box in d.get("cajas", []):
                xy = box.get("caja_px")
                if not xy or len(xy) != 4 or box.get("fuera_campo"):
                    continue
                pose = box.get("pose_px") or []
                boxes.append([[round(v) for v in xy], box.get("grupo"),
                              round(box.get("conf") or 0, 2),
                              [[round(p[0]), round(p[1]), round(p[2]*10)] for p in pose] if len(pose)==17 else []])
            overlays.append([round((frame-start)/30, 2), boxes])
    out = ROOT/"content/processed"/case
    write(out/"track.json", {"fps": 10, "duration": 20, "dimensions": [length, width], "frames": track})
    write(out/"camera.json", {"format": "quaternion", "samples": calibration})
    # Perception coordinates are in flujo.alto_entrada space, not source pixels.
    meta = json.loads((base/"04_percepcion"/"meta.json").read_text(encoding="utf-8"))
    video_meta = json.loads((base/"00_ficha"/"partido_inicial.json").read_text(encoding="utf-8"))["video"]
    input_height = meta["flujo"]["alto_entrada"]
    input_width = round(input_height * video_meta["ancho"] / video_meta["alto"])
    write(out/"overlay.json", {"width": input_width, "height": input_height, "fps": 5, "frames": overlays})
    video = next((source/case/"tramo_000_180").glob("*.mp4"))
    dest = ROOT/"media/processed"/(case+".mp4")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with av.open(str(video)) as src, av.open(str(dest), "w") as dst:
        stream = dst.add_stream("libx264", rate=30)
        stream.width, stream.height, stream.pix_fmt = 960, 540, "yuv420p"
        stream.options = {"crf": "23", "preset": "fast", "movflags": "+faststart"}
        for i, frame in enumerate(src.decode(video=0)):
            if i < start:
                continue
            if i >= start+600:
                break
            image = frame.reformat(width=960, height=540, format="yuv420p")
            image.pts = i-start
            image.time_base = Fraction(1, 30)
            for packet in stream.encode(image):
                dst.mux(packet)
        for packet in stream.encode():
            dst.mux(packet)
    print(case, "start", start, "dimensions", length, width, "overlays", len(overlays),
          "camera samples", len(calibration), flush=True)
    return {"id": case, "label": label, "cameraType": camera_type, "source": source_url,
            "dimensions": [length, width], "version": "A16-R6", "quality": "degraded",
            "measurements": measurements(base, start, states),
            "track": "content/processed/"+case+"/track.json", "camera": "content/processed/"+case+"/camera.json",
            "overlay": "content/processed/"+case+"/overlay.json", "video": "media/processed/"+case+".mp4"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=SOURCE)
    parser.add_argument("--metadata-only", action="store_true")
    args = parser.parse_args()
    if args.metadata_only:
        target = ROOT/"content/processed/manifest.json"
        cases = json.loads(target.read_text(encoding="utf-8"))
        for case in cases[1:]:
            base = args.source/case["id"]/"gemelo"
            states = rows(base/"05_estado"/"estado.jsonl")
            case["measurements"] = measurements(base, choose(states), states)
            if case["id"] == "hudl_4600528":
                case["label"] = "HUDL · 4600528"
        write(target, cases)
        return
    cases = [{"id": "jaen-zaragoza", "label": "Jaén – Zaragoza", "cameraType": "Retransmisión",
              "version": "v13 + A12", "quality": "estimated", "dimensions": [105, 68],
              "track": "content/match-tracking.json", "camera": "content/match-camera.json",
              "overlay": "content/match-pose.json", "video": "media/jaen-zaragoza-tracking.mp4"}]
    for case in CASES:
        cases.append(export_case(args.source, *case))
    write(ROOT/"content/processed/manifest.json", cases)


if __name__ == "__main__":
    main()
