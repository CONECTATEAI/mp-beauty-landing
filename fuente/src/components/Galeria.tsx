"use client";

import { useEffect, useRef, useState } from "react";
import { business } from "@/data/business";
import { asset } from "@/lib/asset";

export default function Galeria() {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const total = business.gallery.length;

  useEffect(() => {
    const el = pista.current;
    if (!el) return;

    const medir = () => {
      const fin = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= fin - 4) return setActual(total - 1);
      const fichas = [...el.children] as HTMLElement[];
      const inicio = el.scrollLeft + fichas[0].offsetLeft;
      let cerca = 0;
      fichas.forEach((ficha, i) => {
        if (Math.abs(ficha.offsetLeft - inicio) < Math.abs(fichas[cerca].offsetLeft - inicio)) cerca = i;
      });
      setActual(cerca);
    };

    // Arrastre con mouse; en celular se usa el deslizamiento nativo.
    let desde: { x: number; scroll: number } | null = null;
    const bajar = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      desde = { x: e.clientX, scroll: el.scrollLeft };
      el.classList.add("arrastrando");
    };
    const mover = (e: PointerEvent) => {
      if (desde) el.scrollLeft = desde.scroll - (e.clientX - desde.x);
    };
    const soltar = () => {
      desde = null;
      el.classList.remove("arrastrando");
    };

    el.addEventListener("scroll", medir, { passive: true });
    el.addEventListener("pointerdown", bajar);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    return () => {
      el.removeEventListener("scroll", medir);
      el.removeEventListener("pointerdown", bajar);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
    };
  }, [total]);

  const ir = (paso: number) => {
    const el = pista.current;
    if (!el) return;
    const destino = Math.min(total - 1, Math.max(0, actual + paso));
    const ficha = el.children[destino] as HTMLElement;
    el.scrollTo({ left: ficha.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: "smooth" });
  };

  return (
    <section id="trabajos" className="seccion galeria">
      <div className="contenedor galeria-cabeza">
        <div>
          <p className="antetitulo">Trabajos reales</p>
          <h2 className="titulo">
            Así quedan <em>en el estudio</em>
          </h2>
          <p className="bajada">Deslizá para ver más trabajos de MP BEAUTY.</p>
        </div>
        <div className="galeria-control">
          <button type="button" onClick={() => ir(-1)} disabled={actual === 0} aria-label="Trabajo anterior">
            <Flecha />
          </button>
          <span aria-live="polite">
            {actual + 1} <i>de</i> {total}
          </span>
          <button type="button" onClick={() => ir(1)} disabled={actual === total - 1} aria-label="Trabajo siguiente">
            <Flecha derecha />
          </button>
        </div>
      </div>
      <div className="pista" ref={pista} tabIndex={0} role="group" aria-label="Galería de trabajos">
        {business.gallery.map((item) => (
          <figure key={item.src}>
            <img
              src={asset(item.src)}
              alt={item.alt}
              width={item.width}
              height={item.height}
              loading="lazy"
              draggable={false}
            />
          </figure>
        ))}
      </div>
    </section>
  );
}

function Flecha({ derecha = false }: { derecha?: boolean }) {
  return (
    <svg viewBox="0 0 32 12" width="32" height="12" aria-hidden="true" style={derecha ? undefined : { transform: "scaleX(-1)" }}>
      <path d="M0 6h30M25 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
