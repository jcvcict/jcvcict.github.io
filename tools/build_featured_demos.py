"""Create privacy-blurred featured demos from authorised local exports.

Requires OpenCV, Pillow and FFmpeg with libx264. Supply the original files
explicitly. Only the rendered editions are written to the public directory.
"""
import argparse
import os
from pathlib import Path
import shutil
import subprocess

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
W, H, FPS = 1280, 720, 24
DEMO = {
    "twin": (42, 16, (0, 0, 0.5, 0.5),
             ("Gemelo digital", "Digital twin"),
             ("Vídeo real difuminado · vistas digitales sincronizadas", "Blurred live footage · synchronised digital views")),
    "tracking": (3, 14, (0, 0, 1, 1),
                 ("Seguimiento de jugadores", "Player tracking"),
                 ("Imagen difuminada · cajas, trayectorias y vista cenital", "Blurred footage · boxes, tracks and top-down view")),
    "identity": (24, 16, (0, 0, 1, 0.72),
                 ("Continuidad de las pistas", "Track continuity"),
                 ("Experimento de asociación · los resultados son estimaciones", "Association experiment · results are estimates")),
}
GUIDES = {
    "twin": (
        ("La imagen de cámara se presenta difuminada.", "Las vistas digitales muestran una representación estimada de la jugada.", "Compara la vista cenital con las perspectivas del terreno."),
        ("The camera image is blurred.", "The digital views show an estimated representation of play.", "Compare the top-down view with the pitch perspectives.")),
    "tracking": (
        ("La imagen de cámara se presenta difuminada.", "Las marcas y la vista cenital proceden del seguimiento estimado.", "La posición proyectada depende de la calibración."),
        ("The camera image is blurred.", "The marks and top-down view come from estimated tracking.", "Projected positions depend on calibration.")),
    "identity": (
        ("La imagen de cámara se presenta difuminada.", "El experimento compara asociaciones entre pistas durante cruces.", "Las asociaciones son estimaciones y pueden contener errores."),
        ("The camera image is blurred.", "The experiment compares track associations during crossings.", "Associations are estimates and can contain errors.")),
}


def font(size, bold=False):
    base = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    file = base / ("segoeuib.ttf" if bold else "segoeui.ttf")
    if not file.exists():
        file = Path("/usr/share/fonts/truetype/dejavu") / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")
    return ImageFont.truetype(str(file), size)


def background(title, subtitle, lang):
    im = Image.new("RGB", (W, H), "#0b1513")
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 6, H), fill="#c0ff49")
    d.text((32, 14), "JCVCICT  /  MATCH INTELLIGENCE", font=font(15, True), fill="#c0ff49")
    d.text((32, 34), title, font=font(27, True), fill="#eef6f1")
    d.text((32, 669), subtitle, font=font(20), fill="#d2dfd7")
    return im


def blur_camera(region, detector):
    """Soften the camera image and feather stronger blur over detected faces."""
    h, w = region.shape[:2]
    padded = cv2.copyMakeBorder(region, 0, (-h) % 32, 0, (-w) % 32, cv2.BORDER_CONSTANT)
    detector.setInputSize((padded.shape[1], padded.shape[0]))
    _, faces = detector.detect(padded)
    result = cv2.GaussianBlur(region, (0, 0), 1.25)
    for face in (() if faces is None else faces):
        x, y, fw, fh = face[:4]
        if fw < 7 or fh < 7:
            continue
        x0, y0 = max(0, int(x-fw*.35)), max(0, int(y-fh*.45))
        x1, y1 = min(w, int(x+fw*1.35)), min(h, int(y+fh*1.4))
        if x1 <= x0 or y1 <= y0:
            continue
        patch = result[y0:y1, x0:x1]
        blurred = cv2.GaussianBlur(patch, (0, 0), max(5, fw*.55))
        ph, pw = patch.shape[:2]
        mask = np.zeros((ph, pw), np.float32)
        cv2.ellipse(mask, (pw//2, ph//2), (max(1, pw//2-1), max(1, ph//2-1)),
                    0, 0, 360, 1, -1)
        mask = cv2.GaussianBlur(mask, (0, 0), max(1, min(pw, ph)*.12))[..., None]
        patch[:] = (blurred * mask + patch * (1-mask)).astype(np.uint8)
    return result


def render(slug, source, ffmpeg, detector):
    start, seconds, blur_box, titles, subtitles = DEMO[slug]
    cap = cv2.VideoCapture(str(source))
    fps = cap.get(cv2.CAP_PROP_FPS)
    count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
    if not fps or count / fps < start + seconds:
        raise ValueError(f"Source too short or unreadable: {source}")
    cap.set(cv2.CAP_PROP_POS_FRAMES, int(start * fps))
    outputs = []
    for lang in ("es", "en"):
        folder = ROOT / "media/featured" / lang
        folder.mkdir(parents=True, exist_ok=True)
        i = int(lang == "en")
        bg = background(titles[i], subtitles[i], lang)
        outputs.append((folder, bg))
        lines = GUIDES[slug][i]
        cues = [f"00:00:{a:02}.000 --> 00:00:{b:02}.000\n{line}"
                for a, b, line in zip((0, seconds // 3, 2 * seconds // 3),
                                       (seconds // 3, 2 * seconds // 3, seconds), lines)]
        (folder / (slug + ".vtt")).write_text("WEBVTT\n\n" + "\n\n".join(cues) + "\n", encoding="utf-8")
    writers = []
    try:
        for folder, _ in outputs:
            command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y",
                       "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                       "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                       "-preset", "veryfast", "-crf", "21", "-threads", "4",
                       "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(folder / (slug + ".mp4"))]
            writers.append(subprocess.Popen(command, stdin=subprocess.PIPE))
        current, frame = -1, None
        for index in range(seconds * FPS):
            target = int(index * fps / FPS)
            while current < target:
                ok, frame = cap.read()
                if not ok:
                    raise ValueError(f"Cannot decode {source} at frame {target}")
                current += 1
            image = frame.copy()
            h, w = image.shape[:2]
            x0, y0, x1, y1 = [round(v * (w if j % 2 == 0 else h)) for j, v in enumerate(blur_box)]
            region = image[y0:y1, x0:x1]
            image[y0:y1, x0:x1] = blur_camera(region, detector)
            if slug == "tracking":
                # The fixed inset is a schematic pitch, with no camera image.
                mx, my = round(w * 0.83), round(h * 0.40)
                image[:my, mx:] = frame[:my, mx:]
            if slug == "identity":
                image = image[:y1]  # Omit source panels containing player thumbnails.
            rgb = Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
            rgb = ImageOps.contain(rgb, (1248, 580), Image.Resampling.LANCZOS)
            pos = ((W - rgb.width) // 2, 84 + (580 - rgb.height) // 2)
            for (folder, bg), writer in zip(outputs, writers):
                canvas = bg.copy()
                canvas.paste(rgb, pos)
                if index == FPS * 2:
                    canvas.save(folder / (slug + ".jpg"), quality=88, optimize=True)
                writer.stdin.write(canvas.tobytes())
    finally:
        cap.release()
        for writer in writers:
            writer.stdin.close()
        for writer in writers:
            if writer.wait() != 0:
                raise RuntimeError("FFmpeg encoding failed")


def main():
    parser = argparse.ArgumentParser()
    for slug in DEMO:
        parser.add_argument("--" + slug, type=Path, required=True)
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg"))
    parser.add_argument("--face-model", type=Path, required=True, help="YuNet 2023mar ONNX model")
    args = parser.parse_args()
    if not args.ffmpeg:
        parser.error("Provide --ffmpeg or put FFmpeg on PATH")
    cv2.setNumThreads(4)
    detector = cv2.FaceDetectorYN.create(str(args.face_model), "", (320, 320), .55, .3, 5000)
    for slug in DEMO:
        render(slug, getattr(args, slug), args.ffmpeg, detector)
        print("Rendered", slug, flush=True)


if __name__ == "__main__":
    main()
