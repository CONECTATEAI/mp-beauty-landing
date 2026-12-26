import type { NextConfig } from "next";

// GitHub Pages publica el sitio en /mp-beauty-landing/.
// Para un dominio propio: NEXT_PUBLIC_BASE_PATH="" npm run build
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/mp-beauty-landing";

const config: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  reactStrictMode: false,
  devIndicators: false,
};

export default config;
