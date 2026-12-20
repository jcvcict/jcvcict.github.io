"""Export a low-rate, image-space view of the local A12 pose estimates."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=Path(
        r"E:\TFM-datos\sports_slam\A12\pose_maestro\ms09_000_180\pose_gemelo.jsonl"))
    args = parser.parse_args()
    frames = []
    with args.source.open(encoding="utf-8") as source:
        for i, line in enumerate(source):
            if i >= 600:
                break
            if i % 6:
                continue
            data = json.loads(line)
            poses = []
            for key, joints in data["p"].items():
                if len(joints) != 17:
                    continue
                poses.append([key, [[round(x), round(y), round(c*10)] for x, y, c in joints]])
            frames.append([round(i/30, 2), poses])
    (ROOT/"content/match-pose.json").write_text(json.dumps(
        {"width": 1280, "height": 720, "fps": 5, "model": "ViTPose+", "frames": frames},
        separators=(",", ":"), allow_nan=False), encoding="utf-8")
    print(len(frames), "pose frames")


if __name__ == "__main__":
    main()
