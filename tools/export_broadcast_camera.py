"""Export an approximate broadcast camera from the source tracking rays.

The source uses a fixed camera centre for this shot. Orientation is recovered
from the observed pixel and world ray assuming zero roll. Missing observations
are interpolated. Pixel coordinates refer to the 1280 × 720 source panel.
"""
import argparse
import bisect
import json
import math
from pathlib import Path


def export(source, output):
    observations = []
    frames = []
    previous_yaw = None
    with source.open(encoding="utf-8") as f:
        for i, line in enumerate(f):
            if i >= 600:
                break
            d = json.loads(line)
            if i % 3 == 0:
                frames.append((i / 30, d["cam"].get("fx")))
            ball = d.get("balon") or {}
            ray = ball.get("rayo")
            fx = d["cam"].get("fx")
            if not ray or not ball.get("uv") or not fx or not d["cam"].get("fiable"):
                continue
            dx, dy, dz = ray["d"]
            u, v = (ball["uv"][0] - 640) / fx, (ball["uv"][1] - 360) / fx
            pitch = math.asin(max(-1, min(1, dz * math.sqrt(1 + u*u + v*v) /
                                                math.sqrt(1 + v*v)))) + math.atan(v)
            yaw = math.atan2(dx, dy) - math.atan2(u, math.cos(pitch) + v * math.sin(pitch))
            if previous_yaw is not None:
                yaw = previous_yaw + math.atan2(math.sin(yaw-previous_yaw), math.cos(yaw-previous_yaw))
            previous_yaw = yaw
            observations.append((i / 30, ray["C"], yaw, pitch))
    if not observations:
        raise ValueError("No camera rays found in the source")
    times = [o[0] for o in observations]
    samples = []
    for t, fx in frames:
        j = bisect.bisect_left(times, t)
        a = observations[max(0, j-1)]
        b = observations[min(j, len(observations)-1)]
        f = max(0, min(1, (t-a[0])/(b[0]-a[0]))) if b[0] != a[0] else 0
        mix = lambda x, y: x + (y-x)*f
        centre = [mix(x, y) for x, y in zip(a[1], b[1])]
        samples.append([round(t, 3), *[round(x, 6) for x in centre],
                        round(mix(a[2], b[2]), 6), round(mix(a[3], b[3]), 6),
                        round(2 * math.atan(360 / (fx or 3423)) * 180 / math.pi, 4)])
    output.write_text(json.dumps({"scale": 10.38, "samples": samples}, separators=(",", ":")),
                      encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True, help="Source vista.jsonl")
    parser.add_argument("--output", type=Path, default=Path("content/match-camera.json"))
    args = parser.parse_args()
    export(args.source, args.output)
