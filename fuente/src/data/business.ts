/**
 * Datos del estudio. Editá este archivo para cambiar precios, seña,
 * horarios habituales o links. Después volvé a hacer `npm run build`
 * para generar el sitio. El aviso de turnos se edita en public/aviso.json.
 *
 * Más adelante se puede conectar un webhook de n8n / Google Calendar
 * completando `availabilityWebhookUrl`. Si queda vacío, la landing
 * ofrece todos los horarios teóricos según duración y cierre.
 */

export type ServiceId = "manos" | "pies" | "facial" | "lifting" | "combo-cejas";

export interface Service {
  id: ServiceId;
  name: string;
  cardName: string;
  shortName: string;
  detail: string;
  price: number;
  durationHours: number;
  category: "unas" | "facial" | "pestanas";
  image?: string;
  imageAlt?: string;
  excludes?: ServiceId[];
}

export interface TimeWindow {
  open: string;
  close: string;
}

export interface DaySchedule {
  id: string;
  /** Fecha ISO local Argentina, YYYY-MM-DD */
  date: string;
  chip: string;
  label: string;
  /** Una o más franjas de atención. */
  windows: TimeWindow[];
  note?: string;
}

export interface GalleryItem {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface BusinessConfig {
  brand: string;
  brandLine: string;
  instagramHandle: string;
  instagramUrl: string;
  whatsappUrl: string;
  address: string;
  mapsQuery: string;
  mapsUrl: string;
  mercadoPagoAlias: string;
  depositRate: number;
  depositHoldHours: number;
  timezone: string;
  /** Minutos de descanso después del último tratamiento de cada turno */
  bufferMinutes: number;
  /**
   * URL opcional. Si está completa, la landing pide los horarios ocupados.
   * Respuesta esperada: `{ "busy": [{ "date": "2026-12-26", "start": "10:00", "end": "11:00" }] }`
   */
  availabilityWebhookUrl: string;
  services: Service[];
  /** Horario habitual semanal (hora Argentina). 0 = domingo, 1 = lunes, ..., 6 = sábado. [] = cerrado. */
  weeklySchedule: Record<number, TimeWindow[]>;
  /** Primer día del horario habitual */
  bookingStartDate: string;
  /** Cantidad de días corridos que se muestran, empezando por hoy */
  bookingWindowDays: number;
  /** Días cerrados: feriados, vacaciones u otros. Formato "AAAA-MM-DD". */
  closedDates: string[];
  gallery: GalleryItem[];
}

export const business: BusinessConfig = {
  brand: "MP BEAUTY",
  brandLine: "Uñas y Estética",
  instagramHandle: "@beautystudiomdp",
  instagramUrl: "https://www.instagram.com/beautystudiomdp/",
  whatsappUrl: "https://wa.me/qr/XCFZTXF37I7KN1",
  address: "Alvear 1293, Villa Ballester, Buenos Aires, Argentina",
  mapsQuery: "Alvear 1293, Villa Ballester, Buenos Aires",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent("Alvear 1293, Villa Ballester, Buenos Aires"),
  mercadoPagoAlias: "Importadosmpok",
  depositRate: 0.5,
  depositHoldHours: 2,
  timezone: "America/Argentina/Buenos_Aires",
  bufferMinutes: 15,
  availabilityWebhookUrl: "",
  services: [
    {
      id: "manos",
      name: "Uñas semipermanentes manos",
      cardName: "Manos semipermanente",
      shortName: "Semi manos",
      detail: "Manos · 1 h",
      price: 20000,
      durationHours: 1,
      category: "unas",
      image: "./images/manos-semipermanente.webp",
      imageAlt: "Imagen ilustrativa de uñas semipermanentes en manos",
    },
    {
      id: "pies",
      name: "Uñas semipermanentes pies",
      cardName: "Pies semipermanente",
      shortName: "Semi pies",
      detail: "Pies · 1 h",
      price: 20000,
      durationHours: 1,
      category: "unas",
      image: "./images/pies-semipermanente.webp",
      imageAlt: "Imagen ilustrativa de uñas semipermanentes en pies",
    },
    {
      id: "facial",
      name: "Radiofrecuencia + Punta de diamante",
      cardName: "Radiofrecuencia + Punta de diamante",
      shortName: "Facial combinado",
      detail: "Sesión combinada · 30 min",
      price: 30000,
      durationHours: 0.5,
      category: "facial",
      image: "./images/facial-radiofrecuencia.webp",
      imageAlt: "Imagen ilustrativa de radiofrecuencia y punta de diamante",
    },
    {
      id: "lifting",
      name: "Lifting de pestañas",
      cardName: "Lifting de pestañas",
      shortName: "Lifting",
      detail: "Pestañas · 45 min",
      price: 20000,
      durationHours: 0.75,
      category: "pestanas",
      image: "./images/lifting-pestanas.webp",
      imageAlt: "Imagen ilustrativa de lifting de pestañas",
      excludes: ["combo-cejas"],
    },
    {
      id: "combo-cejas",
      name: "Laminado y perfilado + Lifting de pestañas",
      cardName: "Laminado y perfilado + Lifting de pestañas",
      shortName: "Combo cejas + lifting",
      detail: "1 h 30 min",
      price: 30000,
      durationHours: 1.5,
      category: "pestanas",
      image: "./images/combo-cejas-pestanas.webp",
      imageAlt: "Imagen ilustrativa de laminado y perfilado de cejas con lifting de pestañas",
      excludes: ["lifting"],
    },
  ],
  weeklySchedule: {
    0: [], // Domingo: cerrado
    1: [{ open: "10:00", close: "20:00" }], // Lunes
    2: [{ open: "10:00", close: "20:00" }], // Martes
    3: [{ open: "10:00", close: "20:00" }], // Miércoles
    4: [{ open: "10:00", close: "20:00" }], // Jueves
    5: [{ open: "10:00", close: "20:00" }], // Viernes
    6: [{ open: "10:00", close: "20:00" }], // Sábado
  },
  bookingStartDate: "2027-01-01",
  // 31 días corridos: así, desde el 1/1 se puede reservar todo enero, incluido el 31.
  bookingWindowDays: 31,
  // Agregá acá los días en que no atienden, entre comillas y separados por comas.
  // Formato "año-mes-día". Ejemplo: ["2027-01-01", "2027-02-08"].
  // Vacío = se atiende siempre según el horario semanal.
  closedDates: [],
  gallery: [
    {
      src: "./images/trabajo-6-bordeaux.webp",
      alt: "Uñas bordeaux glossy con anillo de brillantes",
      width: 900,
      height: 1126,
    },
    {
      src: "./images/trabajo-3-foto.webp",
      alt: "Uñas nude, negro, animal print y glitter plateado",
      width: 900,
      height: 798,
    },
    {
      src: "./images/trabajo-7-negro-violeta.webp",
      alt: "Uñas coffin negro y violeta glitter",
      width: 900,
      height: 1126,
    },
    {
      src: "./images/trabajo-2.webp",
      alt: "Uñas rojo glossy con acento de glitter",
      width: 900,
      height: 1126,
    },
  ],
};
