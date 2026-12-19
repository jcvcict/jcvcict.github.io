"""Build bilingual, captioned video editions while retaining the source footage.

Requires Pillow, OpenCV and FFmpeg with libx264. Pass --ffmpeg to select a binary.
The source videos in media/ are never modified.
"""
import argparse
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

import cv2
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
W, H, FPS = 1440, 900, 24
BG, PANEL, INK, MUTED, ACCENT = "#0b1513", "#13231e", "#eef6f1", "#b8c9c0", "#c0ff49"
FONT_DIR = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"


def font(size, bold=False):
    path = FONT_DIR / ("segoeuib.ttf" if bold else "segoeui.ttf")
    if not path.exists():
        path = Path("/usr/share/fonts/truetype/dejavu") / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")
    return ImageFont.truetype(str(path), size)


def wrap(draw, text, face, width):
    lines, line = [], ""
    for word in text.split():
        candidate = (line + " " + word).strip()
        if line and draw.textlength(candidate, font=face) > width:
            lines.append(line)
            line = word
        else:
            line = candidate
    return lines + ([line] if line else [])


def write_lines(draw, text, x, y, width, size, colour, bold=False, max_lines=4):
    while True:
        face = font(size, bold)
        lines = wrap(draw, text, face, width)
        if len(lines) <= max_lines or size <= 20:
            break
        size -= 2
    for line in lines:
        draw.text((x, y), line, font=face, fill=colour, anchor="lt")
        y += round(size * 1.22)
    return y


def card(title, note, category, number, poster, final=False, english=False):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 10, H), fill=ACCENT)
    d.text((64, 54), "JCVCICT   /   " + category, font=font(25, True), fill=ACCENT, anchor="lt")
    d.text((64, 126), ("SCOPE" if english else "ALCANCE") if final else
           ("VIDEO EVIDENCE" if english else "EVIDENCIA EN VÍDEO"),
           font=font(23, True), fill=MUTED, anchor="lt")
    y = write_lines(d, title, 64, 180, 770, 62, INK, True, 2)
    d.rectangle((64, y + 24, 132, y + 29), fill=ACCENT)
    write_lines(d, note, 64, y + 54, 735, 38, MUTED, max_lines=4)
    thumb = ImageOps.contain(Image.open(poster).convert("RGB"), (500, 370))
    d.rounded_rectangle((865, 180, 1380, 600), radius=16, fill=PANEL)
    im.paste(thumb, (1122 - thumb.width // 2, 390 - thumb.height // 2))
    d.text((64, H - 65), "Juan Carlos Vargas Camacho", font=font(24), fill=MUTED, anchor="lt")
    d.text((1280, H - 65), number, font=font(24, True), fill=ACCENT, anchor="rt")
    return im


def overlay(title, category, number, label, note, footer_y):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 91), fill=BG)
    d.rectangle((16, 20, 21, 72), fill=ACCENT)
    d.text((38, 17), category + "   /   " + number, font=font(19, True), fill=ACCENT, anchor="lt")
    write_lines(d, title, 38, 43, W - 76, 33, INK, True, 1)
    d.rectangle((0, footer_y, W, H), fill=BG)
    d.rectangle((16, footer_y + 12, 21, H - 12), fill=ACCENT)
    d.text((38, footer_y + 10), label, font=font(19, True), fill=ACCENT, anchor="lt")
    write_lines(d, note, 38, footer_y + 35, W - 76, 29, INK, max_lines=2)
    return im


def detail_frame(frame, focus, english, source_labels):
    """Show the complete source frame alongside the marked, enlarged region."""
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    source = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    sw, sh = source.size
    box = tuple(round(v * (sw if i % 2 == 0 else sh)) for i, v in enumerate(focus))
    if not (0 <= box[0] < box[2] <= sw and 0 <= box[1] < box[3] <= sh):
        raise ValueError(f"Invalid focus region {focus}")
    full = ImageOps.contain(source, (820, 530), Image.Resampling.LANCZOS)
    crop = ImageOps.contain(source.crop(box), (540, 530), Image.Resampling.LANCZOS)
    fx, fy = 24 + (820 - full.width) // 2, 170 + (530 - full.height) // 2
    cx, cy = 876 + (540 - crop.width) // 2, 170 + (530 - crop.height) // 2
    d.rounded_rectangle((24, 150, 844, 720), 12, fill=PANEL)
    d.rounded_rectangle((876, 150, 1416, 720), 12, fill=PANEL)
    im.paste(full, (fx, fy))
    im.paste(crop, (cx, cy))
    d.rectangle((fx + box[0] * full.width / sw, fy + box[1] * full.height / sh,
                 fx + box[2] * full.width / sw, fy + box[3] * full.height / sh),
                outline=ACCENT, width=3)
    d.text((24, 118), "Full frame" if english else "Fotograma completo",
           font=font(24, True), fill=MUTED, anchor="lt")
    d.text((876, 118), "Enlarged detail" if english else "Detalle ampliado",
           font=font(24, True), fill=ACCENT, anchor="lt")
    if english:
        write_lines(d, "Source labels: " + source_labels, 24, 736, W - 48, 23, MUTED, max_lines=2)
    return im


def render(slug, lang, title, notes, cue, timing, ffmpeg):
    english = lang == "en"
    source = ROOT / "media" / (slug + ".mp4")
    poster = ROOT / "media" / (slug + ".jpg")
    cap = cv2.VideoCapture(str(source))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    source_fps = cap.get(cv2.CAP_PROP_FPS)
    frames = cap.get(cv2.CAP_PROP_FRAME_COUNT)
    cap.set(cv2.CAP_PROP_POS_MSEC, cue * 1000)
    valid_frame, frame = cap.read()
    cap.release()
    if not valid_frame or not width or not height or not source_fps or not 0 <= cue < frames / source_fps:
        raise ValueError(f"Invalid source or cue for {slug}")
    scale = min((W - 32) / width, 684 / height)
    sw, sh = int(width * scale) // 2 * 2, int(height * scale) // 2 * 2
    x, footer_y = (W - sw) // 2, 96 + sh + 12
    offset = int(round(cue * FPS))
    freeze = timing["freeze_seconds"]
    intro, outro = timing["intro_seconds"], timing["outro_seconds"]
    category = "MATCH INTELLIGENCE" if slug != "plantilla" else "FC ASSISTANT"
    number = "17 / 17" if slug == "plantilla" else timing["numbers"][slug]
    watch, detail, limit = (notes[1], notes[3], notes[5]) if english else (notes[0], notes[2], notes[4])
    labels = ("WATCH", "PAUSED DETAIL", "SCOPE") if english else ("OBSERVA", "DETALLE EN PAUSA", "ALCANCE")
    output = ROOT / "media" / "editions" / lang / (slug + ".mp4")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="portfolio-edition-") as tmp:
        tmp = Path(tmp)
        card(title, watch, category, number, poster, english=english).save(tmp / "intro.png")
        with Image.open(tmp / "intro.png") as preview:
            preview.save(output.with_suffix(".jpg"), quality=88, optimize=True)
        card(title, limit, category, number, poster, final=True, english=english).save(tmp / "outro.png")
        for i, (label, note) in enumerate(zip(labels, (watch, detail, limit))):
            overlay(title, category, number, label, note, 792 if i == 1 else footer_y).save(tmp / f"overlay{i}.png")
        detail_frame(frame, timing["focus"][slug], english, timing["source_labels_en"][slug]).save(tmp / "detail.png")
        command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source)]
        for name in ("intro", "overlay0", "overlay1", "overlay2", "outro", "detail"):
            command += ["-loop", "1", "-framerate", str(FPS), "-i", str(tmp / (name + ".png"))]
        # Freeze the original frame at the documented cue, then resume at the next frame.
        freeze_start = (offset + 1) / FPS
        freeze_end = freeze_start + freeze
        filters = (
            f"[0:v]fps={FPS},scale={sw}:{sh}:flags=lanczos,pad={W}:{H}:{x}:96:0x0b1513,"
            f"setsar=1,format=yuv420p,split=2[a][b];"
            f"[a]trim=end_frame={offset+1},setpts=PTS-STARTPTS[aa];"
            f"[b]trim=start_frame={offset+1},setpts=PTS-STARTPTS[bb];"
            f"[6:v]trim=duration={freeze},setpts=PTS-STARTPTS,format=yuv420p[detail];"
            f"[aa][detail][bb]concat=n=3:v=1:a=0[body];"
            f"[body][2:v]overlay=shortest=1:enable='lt(t,{freeze_start})'[v1];"
            f"[v1][3:v]overlay=shortest=1:enable='between(t,{freeze_start},{freeze_end})'[v2];"
            f"[v2][4:v]overlay=shortest=1:enable='gt(t,{freeze_end})'[v3];"
            f"[1:v]trim=duration={intro},setpts=PTS-STARTPTS,format=yuv420p[opening];"
            f"[5:v]trim=duration={outro},setpts=PTS-STARTPTS,format=yuv420p[closing];"
            f"[opening][v3][closing]concat=n=3:v=1:a=0[out]"
        )
        command += ["-filter_complex_threads", "2", "-filter_complex", filters, "-map", "[out]",
                    "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                    "-threads", "6", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(output)]
        subprocess.run(command, check=True)
    print(f"{lang}/{slug}: {output.stat().st_size:,} bytes", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg"))
    parser.add_argument("--clip", help="Render one source, for review")
    parser.add_argument("--lang", choices=("es", "en"), help="Render one language")
    parser.add_argument("--posters-only", action="store_true", help="Build edition thumbnails without encoding")
    args = parser.parse_args()
    if not args.ffmpeg and not args.posters_only:
        parser.error("Provide --ffmpeg or put FFmpeg on PATH")
    clips = json.loads((ROOT / "content/clips.json").read_text(encoding="utf-8"))
    editorial = json.loads((ROOT / "content/video_notes.json").read_text(encoding="utf-8"))
    items = [(c[0], c[2], c[3], q[0]) for c, q in zip(clips["clips"], clips["cues"], strict=True)]
    items.append(("plantilla", "Selección de plantilla", "Squad selection", 8))
    editorial["numbers"] = {item[0]: f"{i:02} / 17" for i, item in enumerate(items, 1)}
    if set(editorial["clips"]) != {item[0] for item in items}:
        raise ValueError("Editorial notes must cover every video")
    durations = {}
    for slug, *_ in items:
        cap = cv2.VideoCapture(str(ROOT / "media" / (slug + ".mp4")))
        fps = cap.get(cv2.CAP_PROP_FPS)
        durations[slug] = round(cap.get(cv2.CAP_PROP_FRAME_COUNT) / fps, 3)
        cap.release()
    (ROOT / "content/video_durations.json").write_text(
        json.dumps(durations, indent=2) + "\n", encoding="utf-8")
    for slug, es, en, cue in items:
        if args.clip and slug != args.clip:
            continue
        for lang in ([args.lang] if args.lang else ["es", "en"]):
            if args.posters_only:
                target = ROOT / "media/editions" / lang / (slug + ".jpg")
                target.parent.mkdir(parents=True, exist_ok=True)
                english = lang == "en"
                notes = editorial["clips"][slug]
                category = "FC ASSISTANT" if slug == "plantilla" else "MATCH INTELLIGENCE"
                card(en if english else es, notes[int(english)], category, editorial["numbers"][slug],
                     ROOT / "media" / (slug + ".jpg"), english=english).save(target, quality=88, optimize=True)
            else:
                render(slug, lang, en if lang == "en" else es, editorial["clips"][slug], cue, editorial, args.ffmpeg)


if __name__ == "__main__":
    main()
