import { business } from "../src/data/business.ts";
import {
  durationLabel,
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

const [saturday, sunday, monday, tuesday, wednesday, thursday] = business.holidayDays;

assert(formatDayHours(saturday) === "10:00 a 20:00", "horario sábado");
assert(formatDayHours(sunday) === "14:00 a 20:00", "horario domingo");
assert(formatDayHours(monday) === "16:00 a 21:00", "horario lunes");
assert(formatDayHours(tuesday) === "10:00 a 16:00", "horario martes");
assert(
  formatDayHours(wednesday) === "10:00 a 15:30 y 20:00 a 23:00",
  "horario miércoles partido",
);
assert(formatDayHours(thursday) === "09:00 a 17:00", "horario jueves");

same(
  generateStartTimes(business, saturday, 1),
  ["10:00", "11:15", "12:30", "13:45", "15:00", "16:15", "17:30", "18:45"],
  "grilla sábado 1 h",
);
same(
  generateStartTimes(business, sunday, 1),
  ["14:00", "15:15", "16:30", "17:45", "19:00"],
  "grilla domingo 1 h",
);
same(
  generateStartTimes(business, monday, 1),
  ["16:00", "17:15", "18:30", "19:45"],
  "grilla lunes 1 h",
);
same(
  generateStartTimes(business, tuesday, 1),
  ["10:00", "11:15", "12:30", "13:45", "15:00"],
  "grilla martes 1 h",
);
same(
  generateStartTimes(business, wednesday, 1),
  ["10:00", "11:15", "12:30", "13:45", "20:00", "21:15"],
  "grilla miércoles 1 h",
);
same(
  generateStartTimes(business, thursday, 1),
  ["09:00", "10:15", "11:30", "12:45", "14:00", "15:15"],
  "grilla jueves 1 h",
);

const mondayDouble = generateStartTimes(business, monday, 2);
assert(mondayDouble.includes("19:00"), "lunes DOBLE llega hasta 19:00");
assert(mondayDouble.at(-1) === "19:00", "lunes DOBLE último inicio 19:00");
assert(!mondayDouble.includes("19:45"), "lunes DOBLE no arranca 19:45");

const mondayTriple = generateStartTimes(business, monday, 3);
assert(mondayTriple.includes("18:00"), "lunes TRIPLE llega hasta 18:00");
assert(mondayTriple.at(-1) === "18:00", "lunes TRIPLE último inicio 18:00");

const wednesdayDouble = generateStartTimes(business, wednesday, 2);
assert(
  wednesdayDouble.every((slot) => slot < "15:30" || slot >= "20:00"),
  "miércoles DOBLE no cruza el cierre",
);
assert(!wednesdayDouble.includes("13:45"), "miércoles DOBLE no arranca 13:45");
assert(wednesdayDouble.includes("13:30"), "miércoles DOBLE puede terminar 15:30");
assert(wednesdayDouble.includes("21:00"), "miércoles DOBLE noche hasta 21:00");
assert(!wednesdayDouble.includes("21:15"), "miércoles DOBLE no arranca 21:15");

const wednesdayTriple = generateStartTimes(business, wednesday, 3);
assert(wednesdayTriple.includes("12:30"), "miércoles TRIPLE mañana hasta 12:30");
assert(wednesdayTriple.includes("20:00"), "miércoles TRIPLE noche 20:00");
assert(!wednesdayTriple.includes("21:15"), "miércoles TRIPLE no entra de noche tarde");

const blocked = generateStartTimes(business, saturday, 1, [
  { date: "2026-12-26", start: "10:00", end: "11:00" },
]);
assert(!blocked.includes("10:00"), "bloque ocupado saca 10:00");
assert(blocked.includes("11:15"), "el siguiente turno de la grilla sigue libre");


const lifting = summarizeBooking(business, ["lifting"]);
assert(lifting.durationHours === 0.75, "lifting = 45 min");
assert(lifting.durationText === "45 min", "etiqueta lifting 45 min");
assert(lifting.total === 20000, "lifting $20.000");
assert(lifting.deposit === 10000, "seña lifting $10.000");

const comboCejas = summarizeBooking(business, ["combo-cejas"]);
assert(comboCejas.durationHours === 1.5, "combo cejas + lifting = 1 h 30 min");
assert(comboCejas.durationText === "1 h 30 min", "etiqueta combo 1 h 30 min");
assert(comboCejas.total === 30000, "combo cejas $30.000");
assert(comboCejas.deposit === 15000, "seña combo cejas $15.000");

const comboManos = summarizeBooking(business, ["combo-cejas", "manos"]);
assert(comboManos.durationHours === 2.5, "combo cejas + manos = 2 h 30 min");
assert(comboManos.durationText === "2 h 30 min", "etiqueta combo cejas + manos");

same(
  generateStartTimes(business, saturday, 1.5),
  ["10:00", "11:15", "12:30", "13:45", "15:00", "16:15", "17:30", "18:30"],
  "grilla sábado combo 1 h 30 min",
);
assert(!generateStartTimes(business, saturday, 1.5).includes("18:45"), "sábado combo no termina después de 20:00");

same(
  generateStartTimes(business, sunday, 1.5),
  ["14:00", "15:15", "16:30", "17:45", "18:30"],
  "grilla domingo combo 1 h 30 min",
);
same(
  generateStartTimes(business, monday, 1.5),
  ["16:00", "17:15", "18:30", "19:30"],
  "grilla lunes combo 1 h 30 min",
);
same(
  generateStartTimes(business, tuesday, 1.5),
  ["10:00", "11:15", "12:30", "13:45", "14:30"],
  "grilla martes combo 1 h 30 min",
);
same(
  generateStartTimes(business, wednesday, 1.5),
  ["10:00", "11:15", "12:30", "13:45", "14:00", "20:00", "21:15", "21:30"],
  "grilla miércoles combo 1 h 30 min",
);
same(
  generateStartTimes(business, thursday, 1.5),
  ["09:00", "10:15", "11:30", "12:45", "14:00", "15:15", "15:30"],
  "grilla jueves combo 1 h 30 min",
);

console.log("check-booking: ok");
