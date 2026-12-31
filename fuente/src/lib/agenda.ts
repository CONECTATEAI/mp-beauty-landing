import type { BusinessConfig, DaySchedule } from "../data/business";

const DIAS = [
  ["Dom", "Domingo"],
  ["Lun", "Lunes"],
  ["Mar", "Martes"],
  ["Mié", "Miércoles"],
  ["Jue", "Jueves"],
  ["Vie", "Viernes"],
  ["Sáb", "Sábado"],
];

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/** Genera los próximos días de atención a partir de la fecha actual del estudio. */
export function generateBookingDays(config: BusinessConfig, fechaActual: string): DaySchedule[] {
  const inicio = fechaActual > config.bookingStartDate ? fechaActual : config.bookingStartDate;
  const [year, month, day] = inicio.split("-").map(Number);
  const days: DaySchedule[] = [];

  for (let offset = 0; offset < config.bookingWindowDays; offset++) {
    // UTC solo para sumar días de calendario, sin depender de la zona del visitante.
    const date = new Date(Date.UTC(year, month - 1, day + offset));
    const iso = date.toISOString().slice(0, 10);
    const weekday = date.getUTCDay();
    const windows = config.weeklySchedule[weekday] ?? [];
    if (windows.length === 0 || config.closedDates.includes(iso)) continue;
    const dd = iso.slice(8, 10);
    const mm = iso.slice(5, 7);
    days.push({
      id: iso,
      date: iso,
      chip: `${DIAS[weekday][0]} ${date.getUTCDate()}`,
      label: `${DIAS[weekday][1]} ${dd}/${mm}`,
      windows,
    });
  }
  return days;
}

export function monthLabel(iso: string): string {
  return `${MESES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}
