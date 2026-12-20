"""Build the standalone FC Assistant and copy its static output to the portfolio."""
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "fc-assistant-src"
TARGET = ROOT / "projects/fc-assistant/app"

if __name__ == "__main__":
    npm = shutil.which("npm")
    if not npm:
        raise SystemExit("npm is required")
    subprocess.run([npm, "run", "build"], cwd=SOURCE, check=True)
    if not (SOURCE / "dist/index.html").is_file():
        raise SystemExit("Angular did not produce index.html")
    shutil.copytree(SOURCE / "dist", TARGET, dirs_exist_ok=True)
    print(f"Published build to {TARGET}")
