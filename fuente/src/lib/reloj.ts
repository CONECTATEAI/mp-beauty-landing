import type { DaySchedule } from "../data/business";

/** Fecha y minutos actuales en el estudio, sin importar dónde esté la clienta. */
export function ahoraEn(timezone: string, date = new Date()): { fecha: string; minutos: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    fecha: `${parts.year}-${parts.month}-${parts.day}`,
    minutos: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

const minutos = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

/** Saca los horarios que ya pasaron. */
export function sinPasados(
  slots: string[],
  day: DaySchedule,
  now: { fecha: string; minutos: number },
): string[] {
  if (day.date > now.fecha) return slots;
  if (day.date < now.fecha) return [];
  return slots.filter((slot) => minutos(slot) > now.minutos);
}
