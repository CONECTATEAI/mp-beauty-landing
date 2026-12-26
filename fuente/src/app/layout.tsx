import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { asset } from "@/lib/asset";
import "./globals.css";

const cormorant = localFont({
  src: [
    { path: "../fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtK.woff2", style: "normal", weight: "300 700" },
    { path: "../fonts/co3ZmX5slCNuHLi8bLeY9MK7whWMhyjYrEtImSo.woff2", style: "italic", weight: "300 700" },
  ],
  variable: "--font-cormorant",
  display: "swap",
});

const jost = localFont({
  src: [{ path: "../fonts/92zatBhPNqw73oTd4g.woff2", style: "normal", weight: "100 900" }],
  variable: "--font-jost",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://conectateai.github.io"),
  title: "MP BEAUTY | Turnos para las fiestas · Villa Ballester",
  description:
    "Reservá tu turno en MP BEAUTY, Alvear 1293, Villa Ballester. Semipermanente manos y pies, radiofrecuencia + punta de diamante, lifting de pestañas y laminado y perfilado + lifting. Seña 50%.",
  icons: { icon: asset("favicon.png") },
  openGraph: {
    title: "MP BEAUTY | Turnos para las fiestas",
    description: "Tus uñas y tu piel listas para las fiestas. Villa Ballester · @beautystudiomdp",
    images: [asset("images/compartir.jpg")],
    locale: "es_AR",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#3a0615",
};

/**
 * Antes del primer dibujo decide si el equipo recibe la versión 3D.
 * Quedan con la imagen de respaldo: sin WebGL, con "reducir movimiento",
 * con ahorro de datos o con muy poca memoria.
 */
const detectar3d = `(function(){try{
var q=location.search.indexOf('sin3d')>-1;
var c=navigator.connection||{};
if(q||matchMedia('(prefers-reduced-motion: reduce)').matches||c.saveData||(navigator.deviceMemory&&navigator.deviceMemory<2))return;
var g=document.createElement('canvas').getContext('webgl2');
if(!g)return;
var l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext();
document.documentElement.classList.add('con-3d');
}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${cormorant.variable} ${jost.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: detectar3d }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
