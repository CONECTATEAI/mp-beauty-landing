/**
 * Datos del estudio. Editá este archivo para cambiar precios, seña,
 * horarios de fiestas o links. Después volvé a hacer `npm run build`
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
  /** Una o más franjas. El miércoles 30 tiene corte al mediodía/tarde. */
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
  holidayDays: DaySchedule[];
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
  holidayDays: [
    {
      id: "2026-12-26",
      date: "2026-12-26",
      chip: "Sáb 26",
      label: "Sábado 26/12",
      windows: [{ open: "10:00", close: "20:00" }],
    },
    {
      id: "2026-12-27",
      date: "2026-12-27",
      chip: "Dom 27",
      label: "Domingo 27/12",
      windows: [{ open: "14:00", close: "20:00" }],
    },
    {
      id: "2026-12-28",
      date: "2026-12-28",
      chip: "Lun 28",
      label: "Lunes 28/12",
      windows: [{ open: "16:00", close: "21:00" }],
    },
    {
      id: "2026-12-29",
      date: "2026-12-29",
      chip: "Mar 29",
      label: "Martes 29/12",
      windows: [{ open: "10:00", close: "16:00" }],
    },
    {
      id: "2026-12-30",
      date: "2026-12-30",
      chip: "Mié 30",
      label: "Miércoles 30/12",
      windows: [
        { open: "10:00", close: "15:30" },
        { open: "20:00", close: "23:00" },
      ],
      note: "Cerrado de 15:30 a 20:00",
    },
    {
      id: "2026-12-31",
      date: "2026-12-31",
      chip: "Jue 31",
      label: "Jueves 31/12",
      windows: [{ open: "09:00", close: "17:00" }],
    },
  ],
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
