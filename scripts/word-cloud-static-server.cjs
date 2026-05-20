const http = require("http");
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const port = Number(process.env.PORT || 3021);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function safeJoin(base, rel) {
  const resolvedBase = path.resolve(base);
  const target = path.resolve(resolvedBase, rel.replace(/^\/+/, ""));
  const relative = path.relative(resolvedBase, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }
  return target;
}

function send(res, file, type) {
  if (!file) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found");
    return;
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": type || mime[path.extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  if (pathname.startsWith("/_next/static/")) {
    return send(res, safeJoin(path.join(root, ".next", "static"), pathname.replace("/_next/static/", "")));
  }
  if (pathname.startsWith("/imagery/") || pathname === "/favicon.ico") {
    return send(res, safeJoin(path.join(root, "public"), pathname));
  }

  const route = pathname === "/" ? "/zh" : pathname.replace(/\/$/, "");
  return send(res, path.join(root, ".next", "server", "app", `${route.slice(1)}.html`), "text/html; charset=utf-8");
});

server.listen(port, "127.0.0.1", () => console.log(`ready http://127.0.0.1:${port}`));
