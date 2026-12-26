// Vista previa local idéntica a GitHub Pages: http://localhost:4391/mp-beauty-landing/
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
const root = path.resolve("sitio");
const base = "/mp-beauty-landing";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".txt": "text/plain" };
const port = Number(process.env.PORT ?? 4391);
http
  .createServer((req, res) => {
    let url = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (!url.startsWith(base + "/")) {
      res.writeHead(302, { location: base + "/" });
      return res.end();
    }
    url = url.slice(base.length);
    if (url.endsWith("/")) url += "index.html";
    const file = path.join(root, url);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end("No encontrado");
    }
    const type = types[path.extname(file)] ?? "application/octet-stream";
    const body = fs.readFileSync(file);
    if (/html|javascript|css|json|plain/.test(type)) {
      res.writeHead(200, { "content-type": type, "content-encoding": "gzip" });
      return res.end(zlib.gzipSync(body));
    }
    res.writeHead(200, { "content-type": type });
    res.end(body);
  })
  .listen(port, () => console.log("http://localhost:" + port + base + "/"));
