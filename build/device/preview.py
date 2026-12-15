"""Serve the published player files under the same /play path as Vercel."""

import argparse
import io
import json
import secrets
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


DEPLOY = Path(__file__).resolve().parents[2] / "task-matter-deploy"
ROUTES = {
    "/play": "device.html",
    "/play/": "device.html",
    "/tm-i18n.js": "tm-i18n.js",
    "/matter-core.js": "matter-core.js",
    "/matter-core-pi.js": "matter-core-pi.js",
    **{"/" + file: file for file in (
        "vendor/qrcode.js",
        "vendor/three-r160/build/three.module.js",
        "vendor/three-r160/examples/jsm/environments/RoomEnvironment.js",
        "vendor/three-r160/examples/jsm/utils/BufferGeometryUtils.js",
        "vendor/three-r160/examples/jsm/geometries/RoundedBoxGeometry.js",
    )},
}


class PlayerHandler(SimpleHTTPRequestHandler):
    def version(self):
        return "-".join(str(path.stat().st_mtime_ns) for path in (
            DEPLOY / "device.html", DEPLOY / "matter-core.js", DEPLOY / "matter-core-pi.js", Path(__file__).with_name("diagnose.js")))

    def reply(self, data, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return io.BytesIO(data)

    def log_request(self, code="-", size="-"):
        if self.path != "/_version":
            self.log_message("%s %s %s", self.command, urlsplit(self.path).path, code)

    def do_POST(self):
        if (not self.server.diagnose or self.path != "/_graphics"
                or self.headers.get("X-Preview") != self.server.token):
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                return self.send_error(413)
            data = json.loads(self.rfile.read(size))
            allowed = ("build", "stage", "gpu", "browser", "name", "vs", "fs", "link",
                       "error", "gl", "lost", "mode", "fps", "width", "draws")
            report = {k: str(data[k])[:400] for k in allowed if k in data}
        except (ValueError, TypeError):
            return self.send_error(400)
        self.log_message("GPU %s", json.dumps(report))
        self.send_response(204)
        self.end_headers()

    def send_head(self):
        path = urlsplit(self.path).path
        if self.server.diagnose:
            if path == "/_version":
                return self.reply(self.version().encode(), "text/plain")
            if path in ("/play", "/play/"):
                js = Path(__file__).with_name("diagnose.js").read_text(encoding="utf8")
                script = js.replace("__TOKEN__", self.server.token).replace("__BUILD__", self.version())
                html = (DEPLOY / "device.html").read_bytes()
                return self.reply(html.replace(b"</head>", b"<script>" + script.encode() +
                                  b"</script></head>", 1), "text/html; charset=utf-8")
        if path not in ROUTES:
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
    parser.add_argument("--diagnose", action="store_true", help="Report WebGL results locally and refresh on rebuild")
    args = parser.parse_args()
    if any(not (DEPLOY / file).is_file() for file in ROUTES.values()):
        parser.error("Missing player build. See build/README.md.")
    with ThreadingHTTPServer((args.bind, args.port), PlayerHandler) as server:
        server.diagnose = args.diagnose
        server.token = secrets.token_hex(16)
        print(f"Task Matter preview at http://{args.bind}:{server.server_port}/play", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
