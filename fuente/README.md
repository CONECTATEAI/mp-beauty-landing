# MP BEAUTY — Landing premium de reservas

Landing para **MP BEAUTY | Uñas y Estética** (@beautystudiomdp), Alvear 1293, Villa Ballester.
Next.js con exportación estática, Tailwind CSS, React Three Fiber, GSAP ScrollTrigger y Framer Motion. Sin servicios pagos.

## Cambiar el aviso de turnos

En la página publicada se edita el `aviso.json` de la raíz del repositorio; en este proyecto es `public/aviso.json`:

- `aviso`: el cartel de la portada
- `bajada`: el texto junto al botón
- `ubicacion`: la línea sobre los días en "Dónde estamos"
- `mostrar`: `true` o `false`
- `mostrarHasta`: después de esa fecha (hora argentina) se oculta solo; vacío = siempre visible

La página lee ese archivo al abrirse: una vez publicada, se puede editar directo en GitHub (`aviso.json`) sin volver a construir.

## Precios, servicios, días y horarios

`src/data/business.ts`. Después hay que correr `npm run build`.

- `weeklySchedule`: horario habitual de cada día (0 = domingo, 1 = lunes, ..., 6 = sábado). Una lista vacía significa cerrado.
- `bookingWindowDays`: cantidad de días corridos que se ofrecen desde hoy (hora Argentina). La agenda se actualiza sola.
- `closedDates`: fechas en las que no se atiende, por ejemplo feriados o vacaciones. Por defecto está vacía. Ejemplo: `closedDates: ["2027-01-01", "2027-02-08"]`.
La lógica de turnos (`src/lib/booking.ts`) es la misma de la landing anterior.

## Comandos

```bash
npm install
npm run dev            # desarrollo
npm run build          # genera ./sitio, listo para GitHub Pages
npm run preview        # http://localhost:4391/mp-beauty-landing/
npm run check:booking  # controla horarios, duraciones y señas
```

El sitio se publica en `/mp-beauty-landing/`. El contenido de `sitio/` va en la raíz del repositorio, incluidos `_next` y `.nojekyll`. Este código fuente está en la carpeta `fuente/`.
Antes de volver a construir, copiá a `public/aviso.json` los cambios que hayas hecho en el `aviso.json` de la raíz, para no pisarlos.
Para un dominio propio: `NEXT_PUBLIC_BASE_PATH="" npm run build`.

## El frasco 3D

- `src/components/bottle/`: geometría, luces y materiales.
- `src/components/Experiencia.tsx`: recorrido con el scroll.
- Sin WebGL, con "reducir movimiento" o con ahorro de datos se muestran `public/images/frasco-*.webp`. Para ver esa versión: `?sin3d`.
