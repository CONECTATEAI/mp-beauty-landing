import { business, type ServiceId } from "../src/data/business.ts";
import { generateBookingDays } from "../src/lib/agenda.ts";
import { ahoraEn, sinPasados } from "../src/lib/reloj.ts";
import {
  buildWhatsAppMessage,
  durationLabel,
  parseTimeToMinutes,
  formatDayHours,
  generateStartTimes,
  summarizeBooking,
} from "../src/lib/booking.ts";

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

function same(actual: string[], expected: string[], message: string): void {
  assert(
    actual.length === expected.length && actual.every((value, index) => value === expected[index]),
    `${message}: ${actual.join(", ")}`,
  );
}

const one = summarizeBooking(business, ["manos"]);
assert(one.durationHours === 1, "1 servicio = 1 h");
assert(durationLabel(1) === "1 h", "etiqueta 1 h");
assert(one.total === 20000, "semi manos $20.000");
assert(one.deposit === 10000, "seña semi $10.000");

const two = summarizeBooking(business, ["manos", "pies"]);
assert(two.durationHours === 2, "2 servicios = 2 h");
assert(durationLabel(2) === "DOBLE (2 h)", "etiqueta DOBLE");
assert(two.total === 40000, "manos+pies $40.000");
assert(two.deposit === 20000, "seña 2 semis $20.000");

const facial = summarizeBooking(business, ["facial"]);
assert(facial.durationHours === 0.5, "facial = 30 min");
assert(durationLabel(facial.durationHours) === "30 min", "etiqueta 30 min");

const manosFacial = summarizeBooking(business, ["manos", "facial"]);
assert(manosFacial.durationHours === 1.5, "manos + facial = 1 h 30 min");
assert(durationLabel(manosFacial.durationHours) === "1 h 30 min", "etiqueta 1 h 30 min");

const all = summarizeBooking(business, ["manos", "pies", "facial"]);
assert(all.durationHours === 2.5, "3 servicios = 2 h 30 min");
assert(durationLabel(all.durationHours) === "2 h 30 min", "etiqueta 2 h 30 min");
assert(durationLabel(2) === "DOBLE (2 h)", "etiqueta DOBLE");
assert(all.total === 70000, "combo completo $70.000");
assert(all.deposit === 35000, "seña combo $35.000");
assert(all.balance === 35000, "saldo combo $35.000");

const config = { ...business, closedDates: [] };
const january = generateBookingDays(config, "2027-01-01");
const dayOf = (date: string) => {
  const found = january.find((day) => day.date === date);
  if (!found) throw new Error("Falta el día " + date);
  return found;
};
const friday = dayOf("2027-01-01");
const saturday = dayOf("2027-01-02");

assert(friday.label === "Viernes 01/01", "primer día: viernes 1 de enero, abierto");
assert(january.length === 26, "enero 2027: 31 días menos 5 domingos");
assert(january.at(-1)?.date === "2027-01-30", "enero completo");
assert(january.every((day) => formatDayHours(day) === "10:00 a 20:00"), "horario habitual 10:00 a 20:00");

for (const start of ["2027-01-01", "2027-01-03", "2027-01-20", "2027-02-28", "2027-12-25", "2028-02-28"]) {
  const days = generateBookingDays(config, start);
  const [y, m, d] = start.split("-").map(Number);
  const expected: string[] = [];
  for (let i = 0; i < business.bookingWindowDays; i++) {
    const date = new Date(Date.UTC(y, m - 1, d + i));
    if (date.getUTCDay() !== 0) expected.push(date.toISOString().slice(0, 10));
  }
  same(days.map((day) => day.date), expected, "agenda móvil desde " + start);
}
assert(business.bookingWindowDays >= 31, "al menos 31 días disponibles");
assert(generateBookingDays(config, "2028-02-28").some((day) => day.date === "2028-02-29"), "año bisiesto");
same(generateBookingDays(config, "2026-12-31").map((day) => day.date), january.map((day) => day.date), "antes de enero ofrece desde el 1/1");

const closed = generateBookingDays({ ...business, closedDates: ["2027-01-01", "2027-01-15"] }, "2027-01-01");
same(closed.map((day) => day.date), january.filter((day) => !["2027-01-01", "2027-01-15"].includes(day.date)).map((day) => day.date), "fechas cerradas");

same(
  generateStartTimes(business, saturday, 1),
  ["10:00", "11:15", "12:30", "13:45", "15:00", "16:15", "17:30", "18:45"],
  "grilla base 1 h",
);

const combinations: [ServiceId[], number][] = [
  [["manos"], 1],
  [["pies"], 1],
  [["facial"], 0.5],
  [["lifting"], 0.75],
  [["combo-cejas"], 1.5],
  [["manos", "pies"], 2],
  [["manos", "pies", "facial"], 2.5],
  [["manos", "pies", "combo-cejas", "facial"], 4],
];
for (const [ids, duration] of combinations) {
  const summary = summarizeBooking(business, ids);
  assert(summary.durationHours === duration, "duración " + ids.join("+"));
  const starts = generateStartTimes(business, friday, summary.durationHours);
  assert(starts.length > 0, "hay horarios para " + ids.join("+"));
  assert(starts.every((slot) => parseTimeToMinutes(slot) >= 600 && parseTimeToMinutes(slot) + duration * 60 <= 1200), "termina antes del cierre: " + ids.join("+"));
  if (duration > 1) assert(parseTimeToMinutes(starts.at(-1)!) + duration * 60 === 1200, "último inicio de combo: " + ids.join("+"));
}

same(
  generateStartTimes(business, saturday, 1.5),
  ["10:00", "11:15", "12:30", "13:45", "15:00", "16:15", "17:30", "18:30"],
  "grilla combo 1 h 30 min",
);
assert(generateStartTimes(business, friday, 2).at(-1) === "18:00", "DOBLE último inicio 18:00");
assert(generateStartTimes(business, friday, 3).at(-1) === "17:00", "TRIPLE último inicio 17:00");

const splitDay = {
  ...friday,
  windows: [
    { open: "10:00", close: "15:30" },
    { open: "20:00", close: "23:00" },
  ],
};
const splitDouble = generateStartTimes(business, splitDay, 2);
assert(splitDouble.every((slot) => slot <= "13:30" || (slot >= "20:00" && slot <= "21:00")), "un turno no cruza dos franjas");

const blocked = generateStartTimes(business, saturday, 1, [
  { date: "2027-01-02", start: "10:00", end: "11:00" },
]);
assert(!blocked.includes("10:00"), "bloque ocupado saca 10:00");
assert(blocked.includes("11:15"), "el siguiente turno de la grilla sigue libre");

// 02:30 UTC del 1/1 todavía es 23:30 del 31/12 en Argentina.
const beforeYear = ahoraEn(business.timezone, new Date("2027-01-01T02:30:00Z"));
assert(beforeYear.fecha === "2026-12-31" && beforeYear.minutos === 23 * 60 + 30, "zona horaria Argentina");
const midday = ahoraEn(business.timezone, new Date("2027-01-01T15:30:00Z"));
const baseSlots = generateStartTimes(business, friday, 1);
same(sinPasados(baseSlots, friday, midday), ["13:45", "15:00", "16:15", "17:30", "18:45"], "saca horarios pasados o actuales");
same(sinPasados(baseSlots, saturday, midday), generateStartTimes(business, saturday, 1), "mañana conserva todos los horarios");
same(sinPasados(generateStartTimes(business, saturday, 1), friday, { fecha: "2027-01-02", minutos: 0 }), [], "día pasado sin horarios");
same(sinPasados(baseSlots, friday, { fecha: "2027-01-01", minutos: 20 * 60 }), [], "después del cierre sin horarios");

const message = buildWhatsAppMessage({ config: business, summary: all, day: friday, startTime: "10:00", clientName: "Prueba" });
for (const text of ["Día: Viernes 01/01", "Horario: 10:00 hs", "Total: $70.000", "Seña 50%: $35.000", "Saldo en el estudio: $35.000", "Alias Mercado Pago: Importadosmpok"]) {
  assert(message.includes(text), "mensaje de reserva incluye " + text);
}

console.log("check-booking: ok");
