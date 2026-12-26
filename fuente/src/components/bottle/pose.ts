/**
 * Estado compartido entre el scroll (GSAP lo escribe) y la escena 3D (lo lee
 * en cada cuadro). Las medidas están en píxeles de pantalla.
 */
export interface BottlePose {
  /** Centro del frasco cerrado. */
  x: number;
  y: number;
  /** Alto del frasco cerrado, con tapa. */
  h: number;
  /** Rotación agregada por el scroll. */
  turn: number;
  /** 0 = cerrado, 1 = pincel afuera y listo para pintar. */
  open: number;
  /** Avance de la pincelada, 0 a 1. */
  sweep: number;
  /** 0 = pincel sobre el trazo, 1 = pincel en reposo junto al frasco. */
  dock: number;
  /** Gotas flotando alrededor del frasco. */
  drops: number;
  /** Intensidad del brillo en el aire. */
  spark: number;
  /** Trazo que se pinta en la página: borde izquierdo, centro vertical, ancho. */
  stroke: { x: number; y: number; w: number };
  /** Puntero normalizado, -1 a 1. */
  px: number;
  py: number;
}

export const createPose = (): BottlePose => ({
  x: 0,
  y: 0,
  h: 400,
  turn: 0,
  open: 0,
  sweep: 0,
  dock: 0,
  drops: 1,
  spark: 1,
  stroke: { x: 0, y: 0, w: 0 },
  px: 0,
  py: 0,
});
