"use client";

import { useEffect, useState } from "react";
import inicial from "../../public/aviso.json";
import { business } from "@/data/business";
import { asset } from "@/lib/asset";
import { ahoraEn } from "@/lib/reloj";

type Datos = typeof inicial;

let pedido: Promise<Datos> | null = null;

/** Lee public/aviso.json: se puede editar en GitHub sin volver a construir el sitio. */
function leer(): Promise<Datos> {
  pedido ??= fetch(asset("aviso.json"), { cache: "no-cache" })
    .then((r) => (r.ok ? (r.json() as Promise<Datos>) : inicial))
    .then((datos) => ({ ...inicial, ...datos }))
    .catch(() => inicial);
  return pedido;
}

function useAviso() {
  const [datos, setDatos] = useState<Datos>(inicial);
  const [vigente, setVigente] = useState(true);
  useEffect(() => {
    void leer().then((nuevos) => {
      setDatos(nuevos);
      setVigente(!nuevos.mostrarHasta || ahoraEn(business.timezone).fecha <= nuevos.mostrarHasta);
    });
  }, []);
  return { datos, visible: datos.mostrar && vigente };
}

export default function Aviso() {
  const { datos, visible } = useAviso();
  if (!visible || !datos.aviso) return null;
  return (
    <p className="aviso">
      <span className="aviso-luz" aria-hidden="true" />
      {datos.aviso}
    </p>
  );
}

export function AvisoTexto({
  campo,
  className,
}: {
  campo: "bajada" | "ubicacion";
  className?: string;
}) {
  const { datos, visible } = useAviso();
  if (!visible || !datos[campo]) return null;
  return <p className={className}>{datos[campo]}</p>;
}
