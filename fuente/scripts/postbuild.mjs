// Copia el sitio exportado a /sitio y agrega .nojekyll (sin él, GitHub Pages ignora _next).
import fs from "node:fs";
fs.writeFileSync("out/.nojekyll", "");
fs.rmSync("sitio", { recursive: true, force: true });
fs.cpSync("out", "sitio", { recursive: true });
console.log("Sitio listo en ./sitio");
