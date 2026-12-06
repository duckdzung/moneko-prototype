"""Disposable desktop shell; never changes product source or root lock."""
import json
import pathlib
import struct
import subprocess
import sys
import time
import zlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "tests/native-spike/src-tauri"


def prepare():
    (FIXTURE / "src").mkdir(parents=True, exist_ok=True)
    (FIXTURE / "icons").mkdir(exist_ok=True)
    (FIXTURE / "Cargo.toml").write_text("""[package]
name = "moneko-native-spike"
version = "0.0.1"
edition = "2021"

[build-dependencies]
tauri-build = { version = "=2.7.6", features = [] }

[dependencies]
tauri = { version = "=2.12.5", features = [] }

[features]
custom-protocol = ["tauri/custom-protocol"]
""", encoding="utf-8")
    (FIXTURE / "build.rs").write_text("fn main() { tauri_build::build() }\n", encoding="utf-8")
    (FIXTURE / "src/main.rs").write_text("""fn main() {
    tauri::Builder::default()
        .on_page_load(|_webview, payload| {
            println!("SPIKE_PAGE {:?} {}", payload.event(), payload.url());
        })
        .run(tauri::generate_context!())
        .expect("native spike launch failed");
}
""", encoding="utf-8")
    config = {
        "productName": "Moneko Desktop Spike",
        "version": "0.0.1",
        "identifier": "dev.moneko.spike",
        "build": {"frontendDist": "../../../dist"},
        "app": {
            "windows": [{"label": "main", "title": "Moneko — synthetic spike",
                         "width": 1100, "height": 760}],
            "security": {
                "csp": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; object-src 'none'; frame-src 'none'",
                "capabilities": []
            }
        },
        "bundle": {"active": False, "icon": ["icons/icon.png", "icons/icon.ico"]}
    }
    (FIXTURE / "tauri.conf.json").write_text(json.dumps(config, indent=2), encoding="utf-8")
    # Deterministic opaque RGBA placeholder; not a product brand asset.
    size = 32
    pixel = bytes((104, 78, 61, 255))
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress((b"\x00" + pixel * size) * size))
           + chunk(b"IEND", b""))
    (FIXTURE / "icons/icon.png").write_bytes(png)
    dib = (struct.pack("<IiiHHIIiiII", 40, size, size * 2, 1, 32, 0, size * size * 4, 0, 0, 0, 0)
           + bytes((61, 78, 104, 255)) * size * size + bytes(size * 4))
    ico = struct.pack("<HHH", 0, 1, 1) + struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(dib), 22) + dib
    (FIXTURE / "icons/icon.ico").write_bytes(ico)


def smoke():
    binary = FIXTURE / "target/debug" / ("moneko-native-spike.exe" if sys.platform == "win32" else "moneko-native-spike")
    evidence = ROOT / "native-evidence"
    evidence.mkdir(exist_ok=True)
    log = evidence / "launch.log"
    with log.open("wb") as output:
        process = subprocess.Popen([str(binary)], stdout=output, stderr=subprocess.STDOUT)
        try:
            deadline = time.monotonic() + 45
            while time.monotonic() < deadline:
                if process.poll() is not None:
                    raise RuntimeError(f"native process exited {process.returncode}")
                content = log.read_text(encoding="utf-8", errors="replace")
                if any("SPIKE_PAGE Finished " in line and ("tauri://localhost" in line or "http://tauri.localhost" in line or "https://tauri.localhost" in line) for line in content.splitlines()):
                    print("Native document load observed; not a React UI or install certification.")
                    return
                time.sleep(1)
            raise RuntimeError("No local document-load marker; hosted GUI may be unavailable")
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
            print(log.read_text(encoding="utf-8", errors="replace"))


if __name__ == "__main__":
    if sys.argv[1:] == ["prepare"]:
        prepare()
    elif sys.argv[1:] == ["smoke"]:
        smoke()
    else:
        raise SystemExit("usage: desktop.py prepare|smoke")
