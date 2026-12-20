"""Export a short synchronized match sequence from the local twin project.

The camera scale and player coordinates are estimates. The source render's
left panel is the annotated broadcast, with the same frame clock as vista.jsonl.
"""
import argparse
import json
import math
from pathlib import Path

import av

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    args = parser.parse_args()
    frames = []
    with (args.source / "vista.jsonl").open(encoding="utf-8") as source:
        for i, line in enumerate(source):
            if i >= 600:
                break
            if i % 3:
                continue
            d = json.loads(line)
            players = []
            if d["cam"]["fiable"]:
                for p in d["jug"]:
                    team = {"grupo_1": 0, "grupo_2": 1}.get(p["equipo"])
                    if team is None:
                        continue
                    x, y = p["X"][:2]
                    x, z = x * 10.38, -y * 10.38
                    if all(math.isfinite(v) for v in (x, z)) and abs(x) <= 52.5 and abs(z) <= 34:
                        players.append([p["tid"], team, round(x, 2), round(z, 2)])
            ball = d["balon"]["X"]
            if ball:
                ball = [round(ball[0] * 10.38, 2), round(-ball[1] * 10.38, 2),
                        round(max(0.11, ball[2] * 10.38), 2)]
                if not all(math.isfinite(v) for v in ball):
                    ball = None
            frames.append([round(i / 30, 3), players, ball])
    out = ROOT / "content" / "match-tracking.json"
    out.write_text(json.dumps({"fps": 10, "duration": 20, "frames": frames},
                              separators=(",", ":"), allow_nan=False), encoding="utf-8")
    video = ROOT / "media" / "jaen-zaragoza-tracking.mp4"
    with av.open(str(args.source / "gemelo_sincronizado.mp4")) as src, av.open(str(video), "w") as dst:
        stream = dst.add_stream("libx264", rate=30)
        stream.width, stream.height, stream.pix_fmt = 960, 540, "yuv420p"
        stream.options = {"crf": "23", "preset": "medium", "movflags": "+faststart"}
        for i, frame in enumerate(src.decode(video=0)):
            if i >= 600:
                break
            pixels = frame.to_ndarray(format="rgb24")[:, :1280].copy()
            image = av.VideoFrame.from_ndarray(pixels, format="rgb24").reformat(width=960, height=540, format="yuv420p")
            for packet in stream.encode(image):
                dst.mux(packet)
        for packet in stream.encode():
            dst.mux(packet)
    print(f"Exported {len(frames)} tracking samples and 20 s of match footage.")


if __name__ == "__main__":
    main()
