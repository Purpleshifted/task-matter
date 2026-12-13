"""Serve the published player files under the same /play path as Vercel."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


DEPLOY = Path(__file__).resolve().parents[2] / "task-matter-deploy"
ROUTES = {
    "/play": "device.html",
    "/play/": "device.html",
    "/matter-core.js": "matter-core.js",
    **{"/" + file: file for file in (
        "vendor/qrcode.js",
        "vendor/three-r160/build/three.module.js",
        "vendor/three-r160/examples/jsm/environments/RoomEnvironment.js",
        "vendor/three-r160/examples/jsm/utils/BufferGeometryUtils.js",
        "vendor/three-r160/examples/jsm/geometries/RoundedBoxGeometry.js",
    )},
}


class PlayerHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        if urlsplit(self.path).path not in ROUTES:
            self.send_error(404, "Local preview serves only /play and its renderer")
            return None
        return super().send_head()

    def translate_path(self, path):
        return str(DEPLOY / ROUTES[urlsplit(path).path])

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", default="127.0.0.1", help="IPv4 address of the preview host")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    if any(not (DEPLOY / file).is_file() for file in ROUTES.values()):
        parser.error("Missing player build. See build/README.md.")
    with ThreadingHTTPServer((args.bind, args.port), PlayerHandler) as server:
        print(f"Task Matter preview at http://{args.bind}:{server.server_port}/play", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
