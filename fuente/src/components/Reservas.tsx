"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import * as m from "framer-motion/m";
import { business, type DaySchedule, type Service, type ServiceId } from "@/data/business";
import {
  buildWhatsAppMessage,
  fetchBusyBlocks,
  formatARS,
  formatDayHours,
  generateStartTimes,
  summarizeBooking,
  type BusyBlock,
} from "@/lib/booking";
import { generateBookingDays, monthLabel } from "@/lib/agenda";
import { asset } from "@/lib/asset";
import { ahoraEn, sinPasados } from "@/lib/reloj";

const grupos: { id: Service["category"]; titulo: string }[] = [
  { id: "unas", titulo: "Uñas" },
  { id: "facial", titulo: "Rostro" },
  { id: "pestanas", titulo: "Pestañas y cejas" },
];

async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

const irA = (selector: string, block: ScrollLogicalPosition = "start") => {
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelector(selector)?.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block });
};

const plata = (valor: number) => formatARS(valor);

export default function Reservas() {
  const [elegidos, setElegidos] = useState<ReadonlySet<ServiceId>>(new Set());
  const [dia, setDia] = useState<DaySchedule | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [ocupados, setOcupados] = useState<BusyBlock[]>([]);
  const [ahora, setAhora] = useState<{ fecha: string; minutos: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [aliasCopiado, setAliasCopiado] = useState(false);
  const [barra, setBarra] = useState(false);
  const relojToast = useRef(0);

  const avisar = useCallback((texto: string) => {
    window.clearTimeout(relojToast.current);
    setToast(texto);
    relojToast.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    const leer = () => setAhora(ahoraEn(business.timezone));
    leer();
    const id = window.setInterval(leer, 30_000);
    document.addEventListener("visibilitychange", leer);
    window.addEventListener("focus", leer);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", leer);
      window.removeEventListener("focus", leer);
    };
  }, []);

  useEffect(() => {
    if (!business.availabilityWebhookUrl) return;
    fetchBusyBlocks(business.availabilityWebhookUrl)
      .then(setOcupados)
      .catch(() => avisar("Mostramos horarios teóricos: no pudimos leer la agenda"));
  }, [avisar]);

  // La barra inferior aparece al dejar la portada y se corre cuando ya está a la vista el botón de WhatsApp.
  useEffect(() => {
    const el = document.querySelector("#servicios");
    if (!el) return;
    const sena = document.querySelector("#confirmar");
    const ver = () => {
      const alto = window.innerHeight;
      const caja = sena?.getBoundingClientRect();
      const enSena = Boolean(caja && caja.top < alto * 0.5 && caja.bottom > alto * 0.4);
      setBarra(el.getBoundingClientRect().top < alto * 0.6 && !enSena);
    };
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);

  // Se generan en el navegador para que siempre partan de la fecha actual.
  const fechaActual = ahora?.fecha;
  const dias = useMemo(
    () => (fechaActual ? generateBookingDays(business, fechaActual) : []),
    [fechaActual],
  );
  const meses = useMemo(() => {
    const gruposMes = new Map<string, DaySchedule[]>();
    for (const item of dias) {
      const mes = item.date.slice(0, 7);
      const grupo = gruposMes.get(mes);
      if (grupo) grupo.push(item);
      else gruposMes.set(mes, [item]);
    }
    return [...gruposMes.values()];
  }, [dias]);

  const resumen = useMemo(() => summarizeBooking(business, elegidos), [elegidos]);
  const hay = resumen.services.length > 0;

  const horarios = useMemo(() => {
    if (!hay || !dia) return [];
    const libres = generateStartTimes(business, dia, resumen.durationHours, ocupados);
    return ahora ? sinPasados(libres, dia, ahora) : libres;
  }, [hay, dia, resumen.durationHours, ocupados, ahora]);

  // Si un horario deja de entrar (o ya pasó), se libera la elección.
  const horaValida = hora && horarios.includes(hora) ? hora : null;
  const lista = Boolean(hay && dia && horaValida);
  const mensaje =
    lista && dia && horaValida
      ? buildWhatsAppMessage({ config: business, summary: resumen, day: dia, startTime: horaValida, clientName: nombre })
      : "";

  const alternar = (servicio: Service) => {
    setElegidos((previos) => {
      const nuevos = new Set(previos);
      if (nuevos.has(servicio.id)) nuevos.delete(servicio.id);
      else {
        for (const otro of servicio.excludes ?? []) nuevos.delete(otro);
        nuevos.add(servicio.id);
      }
      return nuevos;
    });
    setHora(null);
  };

  const confirmar = async () => {
    if (!lista) {
      avisar("Elegí servicios, día y horario");
      irA("#reservar");
      return;
    }
    const copiado = await copiar(mensaje);
    window.open(business.whatsappUrl, "_blank", "noopener,noreferrer");
    avisar(copiado ? "Mensaje copiado ✓" : "Copiá el mensaje y pegalo en WhatsApp");
  };

  const barraEstado =
    lista && dia
      ? { titulo: `${dia.label} · ${horaValida} hs`, detalle: `Seña ${plata(resumen.deposit)}`, boton: "Confirmar", destino: "" }
      : hay
        ? {
            titulo: `${resumen.durationText} · ${plata(resumen.total)}`,
            detalle: `Seña ${plata(resumen.deposit)}`,
            boton: dia ? "Horario" : "Elegir día",
            destino: "#horario",
          }
        : { titulo: "Turnos de lunes a sábado", detalle: "Elegí tu horario", boton: "Reservar", destino: "#servicios" };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 420, damping: 32 }}>
        {/* ---------- Servicios ---------- */}
        <section id="servicios" className="seccion servicios">
          <div className="contenedor servicios-grilla">
            <div className="servicios-muelle" aria-hidden="true">
              <div data-frasco="servicios">
                <img src={asset("images/frasco-cerrado.webp")} alt="" width={900} height={1200} loading="lazy" />
              </div>
            </div>
            <div className="relative z-20">
              <p className="antetitulo">Armá tu turno</p>
              <h2 className="titulo">
                Elegí tus <em>tratamientos</em>
              </h2>
              <p className="bajada">
                Elegí uno o más tratamientos, agrupados en uñas, rostro y pestañas y cejas. Si combinás, las duraciones se
                suman y el descanso queda al final.
              </p>
              {grupos.map((grupo) => {
                const items = business.services.filter((s) => s.category === grupo.id);
                return (
                  <div key={grupo.id} className="grupo" role="group" aria-labelledby={"grupo-" + grupo.id}>
                    <h3 id={"grupo-" + grupo.id}>{grupo.titulo}</h3>
                    <div className={items.length > 1 ? "tarjetas dos" : "tarjetas"}>
                      {items.map((servicio) => (
                        <Tarjeta
                          key={servicio.id}
                          servicio={servicio}
                          elegido={elegidos.has(servicio.id)}
                          ancha={items.length === 1}
                          onClick={() => alternar(servicio)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
              <p className="nota-fotos">Las fotos de los tratamientos son ilustrativas.</p>
            </div>
          </div>
        </section>

        {/* ---------- Reserva ---------- */}
        <section id="reservar" className="seccion reserva">
          <div className="contenedor reserva-grilla">
            <div className="min-w-0">
              <p className="antetitulo">Turnos de lunes a sábado</p>
              <h2 className="titulo">
                Elegí día <em>y horario</em>
              </h2>
              <p className="bajada">
                Atendemos de lunes a sábado de 10:00 a 20:00. Los domingos no atendemos. Elegí la fecha que prefieras. Hora Argentina.
              </p>

              <fieldset className="bloque">
                <legend>Tus tratamientos</legend>
                <div className="fichas">
                  {business.services.map((servicio) => {
                    const on = elegidos.has(servicio.id);
                    return (
                      <m.button
                        key={servicio.id}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        className="ficha"
                        aria-pressed={on}
                        onClick={() => alternar(servicio)}
                      >
                        <span className="ficha-marca" aria-hidden="true">
                          {on ? "✓" : "+"}
                        </span>
                        {servicio.shortName}
                      </m.button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="bloque" id="horario">
                <legend>Día</legend>
                {!ahora && <p className="vacio">Cargando días disponibles…</p>}
                {ahora && dias.length === 0 && (
                  <p className="vacio">No hay días disponibles por ahora. Consultanos por WhatsApp.</p>
                )}
                {meses.map((grupo) => (
                  <div className="dias-mes" key={grupo[0].date.slice(0, 7)}>
                    <p className="dias-mes-nombre">{monthLabel(grupo[0].date)}</p>
                    <div className="dias">
                      {grupo.map((item) => {
                        const [nombreDia, numero] = item.chip.split(" ");
                        const sinHorarioHoy =
                          ahora !== null &&
                          item.date === ahora.fecha &&
                          sinPasados(
                            generateStartTimes(
                              business,
                              item,
                              hay
                                ? resumen.durationHours
                                : Math.min(...business.services.map((s) => s.durationHours)),
                              ocupados,
                            ),
                            item,
                            ahora,
                          ).length === 0;
                        const paso = (ahora ? item.date < ahora.fecha : false) || sinHorarioHoy;
                        return (
                          <m.button
                            key={item.id}
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            className="dia"
                            aria-pressed={dia?.id === item.id}
                            aria-label={item.label}
                            disabled={paso}
                            onClick={() => {
                              setDia(item);
                              setHora(null);
                            }}
                          >
                            <span>{nombreDia}</span>
                            <b>{numero}</b>
                          </m.button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {dia && (
                  <p className="dia-detalle">
                    <strong>{dia.label}</strong> {formatDayHours(dia)}
                    {dia.note && <span>{dia.note}</span>}
                  </p>
                )}
              </fieldset>

              <fieldset className="bloque">
                <legend>Horarios disponibles</legend>
                {!hay || !dia ? (
                  <p className="vacio">Primero elegí al menos un tratamiento y un día.</p>
                ) : horarios.length === 0 ? (
                  <p className="vacio">
                    No hay horarios que entren con esa duración en este día. Probá con menos servicios u otro día.
                  </p>
                ) : (
                  <div className="horas">
                    {horarios.map((h) => (
                      <m.button
                        key={h}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        className="hora"
                        aria-pressed={horaValida === h}
                        onClick={() => {
                          setHora(h);
                          window.setTimeout(() => irA("#nombre", "center"), 60);
                        }}
                      >
                        {h}
                      </m.button>
                    ))}
                  </div>
                )}
              </fieldset>

              <label className="bloque nombre" id="nombre" htmlFor="client-name">
                <span>
                  Tu nombre <em>(opcional)</em>
                </span>
                <input
                  id="client-name"
                  name="client-name"
                  type="text"
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Así te saludamos por WhatsApp"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>
            </div>

            <aside className="resumen" aria-label="Tu resumen">
              <h3>Tu resumen</h3>
              <ul>
                <AnimatePresence initial={false} mode="popLayout">
                  {resumen.services.map((s) => (
                    <m.li key={s.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }}>
                      <span>{s.cardName}</span>
                      <span>{plata(s.price)}</span>
                    </m.li>
                  ))}
                </AnimatePresence>
                {!hay && <li className="resumen-vacio">Todavía no elegiste tratamientos.</li>}
              </ul>
              <dl aria-live="polite">
                <Dato titulo="Duración total" valor={hay ? resumen.durationText : "—"} id="sum-duration" />
                <Dato titulo="Día y horario" valor={dia && horaValida ? `${dia.label} · ${horaValida} hs` : "—"} id="sum-when" />
                <Dato titulo="Total" valor={hay ? plata(resumen.total) : "—"} id="sum-total" />
                <Dato titulo="Seña para reservar (50%)" valor={hay ? plata(resumen.deposit) : "—"} id="sum-deposit" fuerte />
                <Dato titulo="Saldo en el estudio" valor={hay ? plata(resumen.balance) : "—"} id="sum-balance" />
              </dl>
              <button
                type="button"
                className="boton boton-bordo w-full"
                onClick={() => {
                  if (lista) return irA("#confirmar");
                  avisar(!hay ? "Elegí al menos un tratamiento" : !dia ? "Elegí un día" : "Elegí un horario");
                  irA(hay ? "#horario" : "#reservar");
                }}
              >
                Seguir con la seña
              </button>
            </aside>
          </div>
        </section>

        {/* ---------- Confirmación ---------- */}
        <section id="confirmar" className="seccion oscuro confirmar">
          <div className="contenedor confirmar-grilla">
            <div>
              <p className="antetitulo">Seña y confirmación</p>
              <h2 className="titulo">
                Reservá <em>con el 50%</em>
              </h2>
              <p className="bajada">
                Transferí la seña a Mercado Pago y mandanos el comprobante por WhatsApp. El turno queda reservado{" "}
                <strong>{business.depositHoldHours} horas</strong> hasta que llegue el comprobante.
              </p>
              <div className="sena">
                <p>Seña para confirmar</p>
                <p className="sena-monto" id="deposit-amount">
                  <Rodante valor={hay ? plata(resumen.deposit) : "$0"} />
                </p>
                <p className="sena-alias-titulo">Alias de Mercado Pago</p>
                <div className="alias">
                  <code id="alias-value">{business.mercadoPagoAlias}</code>
                  <button
                    type="button"
                    id="copy-alias"
                    onClick={async () => {
                      const ok = await copiar(business.mercadoPagoAlias);
                      setAliasCopiado(ok);
                      avisar(ok ? "Alias copiado ✓" : "No se pudo copiar el alias");
                      window.setTimeout(() => setAliasCopiado(false), 1800);
                    }}
                  >
                    {aliasCopiado ? "Copiado ✓" : "Copiar alias"}
                  </button>
                </div>
              </div>
            </div>
            <div className="mensaje">
              <p>Mensaje listo para enviar</p>
              <pre id="booking-message">{mensaje || "Elegí servicios, día y horario para armar tu mensaje."}</pre>
              <button
                type="button"
                className="boton boton-borde"
                id="copy-message"
                disabled={!lista}
                onClick={async () =>
                  avisar((await copiar(mensaje)) ? "Mensaje copiado ✓" : "No se pudo copiar el mensaje")
                }
              >
                Copiar mensaje de reserva
              </button>
              <button type="button" className="boton boton-bordo" id="confirm-whatsapp" disabled={!lista} onClick={confirmar}>
                Confirmar turno por WhatsApp
              </button>
              <small>
                Al tocar el botón copiamos el mensaje y abrimos WhatsApp. Si el chat no se abre solo, pegá el mensaje y
                envialo.
              </small>
            </div>
          </div>
        </section>

        {/* ---------- Barra fija ---------- */}
        <AnimatePresence>
          {barra && (
            <m.div className="barra" initial={{ y: 110 }} animate={{ y: 0 }} exit={{ y: 110 }} id="sticky-bar">
              <div aria-live="polite">
                <span>{barraEstado.titulo}</span>
                <strong>{barraEstado.detalle}</strong>
              </div>
              <button
                type="button"
                className="boton boton-bordo"
                onClick={() => (barraEstado.destino ? irA(barraEstado.destino) : void confirmar())}
              >
                {barraEstado.boton}
              </button>
            </m.div>
          )}
        </AnimatePresence>

        <div className="toast-zona" role="status" aria-live="polite">
          <AnimatePresence>
            {toast && (
              <m.p key={toast} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                {toast}
              </m.p>
            )}
          </AnimatePresence>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}

function Tarjeta({
  servicio,
  elegido,
  ancha,
  onClick,
}: {
  servicio: Service;
  elegido: boolean;
  ancha: boolean;
  onClick: () => void;
}) {
  return (
    <div data-aparece className="min-w-0">
      <m.button
        type="button"
        className={ancha ? "tarjeta ancha" : "tarjeta"}
        data-id={servicio.id}
        aria-pressed={elegido}
        onClick={onClick}
        whileTap={{ scale: 0.975 }}
      >
        <span className="tarjeta-foto">
          <img src={asset(servicio.image!)} alt={servicio.imageAlt ?? ""} width={720} height={1200} loading="lazy" />
          <span className="tarjeta-marca" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              {elegido ? (
                <m.path
                  key="si"
                  d="M5 12.5l4.6 4.6L19.5 7"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.3 }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              ) : (
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              )}
            </svg>
          </span>
        </span>
        <span className="tarjeta-texto">
          <span className="tarjeta-nombre">{servicio.cardName}</span>
          <span className="tarjeta-detalle">{servicio.detail}</span>
          <span className="tarjeta-precio">
            <b>{plata(servicio.price)}</b>
            <span>Seña {plata(Math.round(servicio.price * business.depositRate))}</span>
          </span>
        </span>
      </m.button>
    </div>
  );
}

function Dato({ titulo, valor, id, fuerte }: { titulo: string; valor: string; id: string; fuerte?: boolean }) {
  return (
    <div className={fuerte ? "fuerte" : undefined}>
      <dt>{titulo}</dt>
      <dd id={id}>
        <Rodante valor={valor} />
      </dd>
    </div>
  );
}

/** Número que cambia con un giro corto. */
function Rodante({ valor }: { valor: string }) {
  return (
    <span className="rodante">
      <AnimatePresence initial={false} mode="popLayout">
        <m.span key={valor} initial={{ y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-70%", opacity: 0 }}>
          {valor}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
