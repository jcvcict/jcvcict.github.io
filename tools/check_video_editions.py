"""Verify encoded editions against the source footage, timing and captions."""
import json
from pathlib import Path
import re

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def frame_at(path, seconds):
    capture = cv2.VideoCapture(str(path))
    capture.set(cv2.CAP_PROP_POS_MSEC, seconds * 1000)
    ok, frame = capture.read()
    capture.release()
    if not ok:
        raise ValueError(f"Cannot decode {path} at {seconds}s")
    return frame


def time_value(value):
    hours, minutes, seconds = value.split(":")
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def main():
    clips = json.loads((ROOT / "content/clips.json").read_text(encoding="utf-8"))
    notes = json.loads((ROOT / "content/video_notes.json").read_text(encoding="utf-8"))
    durations = json.loads((ROOT / "content/video_durations.json").read_text(encoding="utf-8"))
    cues = {c[0]: q[0] for c, q in zip(clips["clips"], clips["cues"], strict=True)}
    cues["plantilla"] = 8
    assert set(cues) == set(notes["clips"]) == set(notes["focus"]) == set(durations)
    intro, freeze, outro = (notes[k] for k in ("intro_seconds", "freeze_seconds", "outro_seconds"))
    checked = 0
    for slug, cue in cues.items():
        source = ROOT / "media" / (slug + ".mp4")
        for lang in ("es", "en"):
            base = ROOT / "media/editions" / lang / slug
            video = base.with_suffix(".mp4")
            capture = cv2.VideoCapture(str(video))
            fps = capture.get(cv2.CAP_PROP_FPS)
            length = capture.get(cv2.CAP_PROP_FRAME_COUNT) / fps
            size = (capture.get(cv2.CAP_PROP_FRAME_WIDTH), capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
            capture.release()
            assert size == (1440, 900) and abs(fps - 24) < .01, (video, size, fps)
            assert abs(length - (intro + durations[slug] + freeze + outro)) < .15, (video, length)
            first = frame_at(video, intro + cue + .3)
            last = frame_at(video, intro + cue + freeze - .2)
            difference = np.abs(first.astype(float) - last.astype(float)).mean()
            assert difference < 2, (video, "unstable pause", difference)
            frame_at(video, .5)
            frame_at(video, length - .5)
            # Compare a moving frame after the pause with its unedited source.
            raw = frame_at(source, cue + .4)
            rendered = frame_at(video, intro + cue + freeze + .4)
            h, w = raw.shape[:2]
            scale = min(1408 / w, 684 / h)
            sw, sh = int(w * scale) // 2 * 2, int(h * scale) // 2 * 2
            x = (1440 - sw) // 2
            rendered = rendered[96:96+sh, x:x+sw]
            a = cv2.resize(raw, (160, 90)).astype(float)
            b = cv2.resize(rendered, (160, 90)).astype(float)
            error = np.abs(a - b).mean()
            assert error < 30, (video, "source mismatch", error)
            with Image.open(base.with_suffix(".jpg")) as poster:
                assert poster.size == (1440, 900), base
            text = base.with_suffix(".vtt").read_text(encoding="utf-8")
            assert text.startswith("WEBVTT") and text.count(" --> ") == 3, base
            for start, end in re.findall(r"(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})", text):
                assert 0 <= time_value(start) < time_value(end) <= length + .15, base
            checked += 1
    print(f"{checked} video editions, pauses, source frames, posters and captions checked.")


if __name__ == "__main__":
    main()
