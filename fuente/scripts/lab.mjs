// node scripts/lab.mjs <salida.png> <ancho> <alto> "<query>"
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const QA = process.env.QA_MODULES ?? "/workspace/mp-beauty/landing-rediseno-qa/node_modules/";
const esbuild = require(QA + "esbuild");
const { chromium } = require(QA + "playwright-core");
await esbuild.build({ entryPoints: ["scripts/laboratorio.tsx"], bundle: true, outfile: "/tmp/lab/lab.js", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error", minify: true });
const server = http.createServer((req, res) => {
  const u = req.url.split("?")[0];
  if (u === "/") return res.end('<!doctype html><body><script src="/lab.js"></script>');
  const f = u === "/lab.js" ? "/tmp/lab/lab.js" : path.join("public", u);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const jobs = process.argv.slice(2);
for (let i = 0; i < jobs.length; i += 4) {
  const [out, w, h, q] = jobs.slice(i, i + 4);
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  page.on("console", (m) => m.type() !== "log" && console.log(m.text().slice(0, 600)));
  page.on("pageerror", (e) => console.log("ERR", e.message));
  await page.goto("http://localhost:" + port + "/?" + q);
  await page.waitForFunction(() => window.listo, null, { timeout: 90000 }).catch((e) => console.log(e.message));
  await page.screenshot({ path: out, omitBackground: true });
  await page.close();
}
await browser.close();
server.close();
