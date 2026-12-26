"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createPose } from "./bottle/pose";

const Frasco = dynamic(() => import("./Frasco"), { ssr: false });

/** En las imágenes de respaldo el frasco ocupa este alto: así coinciden con el 3D. */
const ALTO_EN_IMAGEN = 0.84;

gsap.registerPlugin(ScrollTrigger);
// Recalcular en medio de un desplazamiento lo cortaría: se hace solo al cargar o en reposo.
if (typeof window !== "undefined") ScrollTrigger.config({ autoRefreshEvents: "DOMContentLoaded,load" });

/**
 * Dirige la narrativa: el scroll mueve una línea de tiempo de GSAP que escribe
 * la pose del frasco. Nunca captura el scroll ni bloquea la reserva.
 */
export default function Experiencia() {
  const pose = useRef(createPose());
  const [montar, setMontar] = useState(false);
  const [listo, setListo] = useState(false);
  const [activo, setActivo] = useState(true);
  const [movil, setMovil] = useState(true);

  const fallar = useCallback(() => {
    document.documentElement.classList.remove("con-3d", "frasco-listo");
    setMontar(false);
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const alListo = useCallback(() => {
    document.documentElement.classList.add("frasco-listo");
    setListo(true);
  }, []);

  const alMoverPunta = useCallback((x: number) => {
    const trazo = document.querySelector<HTMLElement>("[data-trazo]");
    if (!trazo) return;
    const { x: x0, w } = pose.current.stroke;
    if (!w) return;
    const visto = pose.current.sweep <= 0.001 ? 0 : pose.current.sweep >= 0.999 ? 1.1 : (x - x0) / w;
    trazo.style.setProperty("--visto", String(Math.max(0, Math.min(1.1, visto))));
  }, []);

  // Carga el 3D después de que la página ya se puede usar.
  useEffect(() => {
    setMovil(window.matchMedia("(max-width: 1023px)").matches);
    if (!document.documentElement.classList.contains("con-3d")) return;
    let hecho = false;
    const cargar = () => {
      if (hecho) return;
      hecho = true;
      setMontar(true);
    };
    const espera = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(cargar, { timeout: 1500 });
      else setTimeout(cargar, 500);
    };
    if (document.readyState === "complete") espera();
    else window.addEventListener("load", espera, { once: true });
    const calma = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cambio = () => calma.matches && fallar();
    calma.addEventListener("change", cambio);
    return () => {
      window.removeEventListener("load", espera);
      calma.removeEventListener("change", cambio);
    };
  }, [fallar]);

  // Aparición suave de textos y tarjetas (nada dentro del formulario de reserva).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const piezas = gsap.utils
        .toArray<HTMLElement>("[data-aparece]")
        .filter((el) => el.getBoundingClientRect().top > window.innerHeight);
      gsap.set(piezas, { y: 44, opacity: 0 });
      ScrollTrigger.batch(piezas, {
        start: "top 92%",
        once: true,
        onEnter: (lote) =>
          gsap.to(lote, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.09, clearProps: "transform" }),
      });
    });
    return () => ctx.revert();
  }, []);

  // Coreografía del frasco.
  useEffect(() => {
    if (!montar) return;
    const p = pose.current;
    const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
    const portada = $("[data-frasco=portada]");
    const escena = $("#escena");
    const fija = $(".escena-fija");
    const trazo = $("[data-trazo]");
    const servicios = $("#servicios");
    const muelle = $("[data-frasco=servicios]");
    const pasos = $("[data-frasco=pasos]");
    const palabras = gsap.utils.toArray<HTMLElement>("[data-palabra]");

    let tl = gsap.timeline({ paused: true });
    let tramos: [number, number][] = [];
    let alto = 0;
    let ultimoY = -1;
    let tiempo = window.scrollY;

    const caja = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + window.scrollY + r.height / 2, w: r.width, h: r.height };
    };

    const armar = () => {
      const W = document.documentElement.clientWidth;
      const H = fija.offsetHeight || window.innerHeight;
      const ancho = W >= 1024;
      const hero = caja(portada);
      const top = escena.getBoundingClientRect().top + window.scrollY;
      const fin = top + escena.offsetHeight - H; // termina la escena fija
      const entrada = Math.max(1, top - H * 0.02);
      const fijo = Math.max(1, fin - top);
      alto = document.documentElement.scrollHeight;

      tl.kill();
      gsap.set(palabras, { clearProps: "all" });
      Object.assign(p, {
        x: hero.x, y: hero.y, h: hero.h * ALTO_EN_IMAGEN,
        turn: 0, open: 0, sweep: 0, dock: 0, drops: 1, spark: 1,
      });

      tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      const escenaPose = ancho
        ? { x: W * 0.25, y: H * 0.56, h: H * 0.62 }
        : { x: W * 0.5, y: H * 0.735, h: Math.min(H * 0.43, W * 1.05) };

      // 1. La portada se va y el frasco baja con la clienta, dando una vuelta.
      tl.to(p, { ...escenaPose, duration: entrada, ease: "power1.inOut" }, 0);
      tl.to(p, { turn: Math.PI * 2, duration: entrada + fijo * 0.12, ease: "power1.inOut" }, 0);
      tl.to(p, { drops: 0, duration: entrada * 0.8 }, entrada * 0.1);
      tl.to(p, { spark: 0.55, duration: entrada }, 0);

      // 2. Se desenrosca la tapa, sale el pincel y pinta.
      tl.to(p, { open: 1, duration: entrada * 0.3 + fijo * 0.4 }, entrada * 0.7);
      tl.to(p, { sweep: 1, duration: fijo * 0.44, ease: "power1.inOut" }, top + fijo * 0.42);
      tl.fromTo(
        palabras,
        { opacity: 0.14, y: 18 },
        { opacity: 1, y: 0, duration: fijo * 0.2, stagger: fijo * 0.13, ease: "power2.out" },
        top + fijo * 0.38,
      );
      tl.to(p, { spark: 0, duration: H * 0.6 }, fin);

      tramos = [];
      if (ancho) {
        // 3a. En escritorio acompaña al costado de las tarjetas.
        const m = caja(muelle);
        const finServicios = servicios.getBoundingClientRect().bottom + window.scrollY;
        tl.to(p, { x: m.x, y: H * 0.68, h: H * 0.44, duration: H * 0.8, ease: "power1.inOut" }, fin);
        tl.to(p, { dock: 1, duration: H * 0.7, ease: "power1.inOut" }, fin + H * 0.05);
        const sale = Math.max(fin + H * 0.82, finServicios - H);
        tl.to(p, { turn: Math.PI * 2 + 0.7, duration: Math.max(1, sale - fin - H * 0.8) }, fin + H * 0.8);
        tl.to(p, { y: H * 0.68 - H * 1.3, duration: H * 1.3 }, sale);
        tramos.push([0, sale + H * 1.3]);
      } else {
        // 3b. En celular se despide con la escena y deja libre la pantalla.
        tl.to(p, { y: escenaPose.y - H * 1.25, duration: H * 1.25 }, fin);
        tramos.push([0, fin + H * 1.25]);
      }

      // 4. Vuelve en los pasos: el pincel entra y el frasco se cierra.
      const c = caja(pasos);
      const desde = Math.max(tramos[0][1] + 2, c.y - H * 1.7);
      const y0 = c.y - desde;
      const hasta = c.y + H * 0.8;
      tl.set(p, { x: c.x, h: c.h * 0.86, dock: 1, open: 1, y: y0, turn: Math.PI * 2 + 0.45, spark: 0.5 }, desde);
      tl.to(p, { y: c.y - hasta, duration: hasta - desde }, desde + 0.01);
      tl.to(p, { open: 0, duration: H * 0.75 }, c.y - H * 1.05);
      tl.to(p, { turn: Math.PI * 2, duration: H * 0.9 }, c.y - H * 1.0);
      tramos.push([desde, hasta]);
      tl.set({}, {}, Math.max(alto, hasta));

      ultimoY = -1;
    };

    let encendido = true;
    const cuadro = () => {
      const y = window.scrollY;
      const salto = Math.abs(y - tiempo) > window.innerHeight * 1.5;
      tiempo = salto ? y : tiempo + (y - tiempo) * 0.16;
      if (Math.abs(y - tiempo) < 0.3) tiempo = y;
      if (tiempo !== ultimoY) {
        tl.time(Math.max(0, tiempo));
        ultimoY = tiempo;
      }
      const r = trazo.getBoundingClientRect();
      p.stroke.x = r.left;
      p.stroke.y = r.top + r.height / 2;
      p.stroke.w = r.width;
      const debe = tramos.some(([a, b]) => tiempo >= a && tiempo <= b) && !document.hidden;
      if (debe !== encendido) {
        encendido = debe;
        setActivo(debe);
      }
    };

    const puntero = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      gsap.to(p, {
        px: (e.clientX / window.innerWidth) * 2 - 1,
        py: (e.clientY / window.innerHeight) * 2 - 1,
        duration: 1.2,
        ease: "power2.out",
        overwrite: "auto",
      });
    };

    armar();
    gsap.ticker.add(cuadro);
    window.addEventListener("pointermove", puntero, { passive: true });

    // La página cambia de alto cuando aparecen horarios: se recalcula sin saltos.
    let pausa = 0;
    let yPrevio = window.scrollY;
    let anchoPrevio = window.innerWidth;
    const revisar = () => {
      window.clearTimeout(pausa);
      pausa = window.setTimeout(() => {
        if (window.scrollY !== yPrevio) {
          yPrevio = window.scrollY;
          revisar();
          return;
        }
        const cambio = Math.abs(document.documentElement.scrollHeight - alto) > 2 || window.innerWidth !== anchoPrevio;
        if (!cambio) return;
        anchoPrevio = window.innerWidth;
        armar();
        ScrollTrigger.refresh();
      }, 180);
    };
    const observar = new ResizeObserver(revisar);
    observar.observe(document.body);

    return () => {
      gsap.ticker.remove(cuadro);
      window.removeEventListener("pointermove", puntero);
      observar.disconnect();
      window.clearTimeout(pausa);
      tl.kill();
      gsap.set(palabras, { clearProps: "all" });
    };
  }, [montar]);

  if (!montar) return null;
  return (
    <div
      className="lienzo"
      aria-hidden="true"
      style={{ opacity: listo ? 1 : 0, visibility: activo ? "visible" : "hidden" }}
    >
      <Frasco pose={pose} activo={activo} movil={movil} onReady={alListo} onTip={alMoverPunta} onError={fallar} />
    </div>
  );
}
