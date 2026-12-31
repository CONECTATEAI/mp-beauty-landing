import type { BusinessConfig, DaySchedule, Service, ServiceId } from "../data/business";

export interface BusyBlock {
  date: string;
  start: string;
  end: string;
}

export interface BookingSummary {
  services: Service[];
  durationHours: number;
  durationText: string;
  total: number;
  deposit: number;
  balance: number;
}

export function formatARS(amount: number): string {
  return `$${amount.toLocaleString("es-AR")}`;
}

export function parseTimeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function selectedServices(
  config: BusinessConfig,
  ids: Iterable<ServiceId>,
): Service[] {
  const wanted = new Set(ids);
  return config.services.filter((service) => wanted.has(service.id));
}

export function summarizeBooking(
  config: BusinessConfig,
  ids: Iterable<ServiceId>,
): BookingSummary {
  const services = selectedServices(config, ids);
  const durationHours = services.reduce((sum, service) => sum + service.durationHours, 0);
  const total = services.reduce((sum, service) => sum + service.price, 0);
  const deposit = Math.round(total * config.depositRate);
  const durationText = durationLabel(durationHours);
  return {
    services,
    durationHours,
    durationText,
    total,
    deposit,
    balance: total - deposit,
  };
}

export function durationLabel(durationHours: number): string {
  if (durationHours === 2) return "DOBLE (2 h)";
  if (durationHours === 3) return "TRIPLE (3 h)";
  if (durationHours === 1) return "1 h";
  if (durationHours <= 0) return "—";
  const totalMinutes = Math.round(durationHours * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

export function formatDayHours(day: DaySchedule): string {
  return day.windows.map((window) => `${window.open} a ${window.close}`).join(" y ");
}

function overlaps(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

function isBlocked(
  config: BusinessConfig,
  start: number,
  duration: number,
  dayBusy: BusyBlock[],
): boolean {
  return dayBusy.some((block) => {
    const busyStart = parseTimeToMinutes(block.start);
    const busyEnd = parseTimeToMinutes(block.end) + config.bufferMinutes;
    return overlaps(start, start + duration + config.bufferMinutes, busyStart, busyEnd);
  });
}

function windowStartTimes(
  config: BusinessConfig,
  window: { open: string; close: string },
  durationHours: number,
  dayBusy: BusyBlock[],
): number[] {
  const open = parseTimeToMinutes(window.open);
  const close = parseTimeToMinutes(window.close);
  const duration = durationHours * 60;
  if (open + duration > close) return [];

  // Grilla base de 1 h + 15 min de descanso = cada 75 min desde la apertura.
  const step = 60 + config.bufferMinutes;
  const starts = new Set<number>();

  for (let start = open; start + duration <= close; start += step) {
    starts.add(start);
  }

  // En combos, el último inicio posible es cierre menos duración
  // (cierre 20:00: DOBLE hasta 18:00, TRIPLE hasta 17:00).
  if (durationHours > 1) {
    const lastStart = close - duration;
    if (lastStart >= open) starts.add(lastStart);
  }

  return [...starts]
    .filter((start) => start + duration <= close)
    .filter((start) => !isBlocked(config, start, duration, dayBusy))
    .sort((a, b) => a - b);
}

export function generateStartTimes(
  config: BusinessConfig,
  day: DaySchedule,
  durationHours: number,
  busy: BusyBlock[] = [],
): string[] {
  if (durationHours <= 0) return [];

  const dayBusy = busy.filter((block) => block.date === day.date);
  const starts = day.windows.flatMap((window) =>
    windowStartTimes(config, window, durationHours, dayBusy),
  );

  return starts.map(formatMinutes);
}

export function buildWhatsAppMessage(options: {
  config: BusinessConfig;
  summary: BookingSummary;
  day: DaySchedule;
  startTime: string;
  clientName: string;
}): string {
  const { config, summary, day, startTime, clientName } = options;
  const name = clientName.trim();
  const greeting = name
    ? `¡Hola! Soy ${name} y quiero reservar un turno en ${config.brand}.`
    : `¡Hola! Quiero reservar un turno en ${config.brand}.`;

  const serviceLines = summary.services
    .map((service) => `• ${service.name} — ${formatARS(service.price)}`)
    .join("\n");

  return [
    greeting,
    "",
    "Servicios:",
    serviceLines,
    "",
    `Duración total: ${summary.durationText}`,
    `Día: ${day.label}`,
    `Horario: ${startTime} hs`,
    "",
    `Total: ${formatARS(summary.total)}`,
    `Seña 50%: ${formatARS(summary.deposit)}`,
    `Saldo en el estudio: ${formatARS(summary.balance)}`,
    `Alias Mercado Pago: ${config.mercadoPagoAlias}`,
    "",
    `Te mando el comprobante para confirmar. El turno queda reservado ${config.depositHoldHours} hs hasta enviar la seña.`,
  ].join("\n");
}

export async function fetchBusyBlocks(url: string): Promise<BusyBlock[]> {
  if (!url) return [];
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`No se pudo leer la disponibilidad (${response.status})`);
  }
  const data = (await response.json()) as { busy?: BusyBlock[] };
  return Array.isArray(data.busy) ? data.busy : [];
}
