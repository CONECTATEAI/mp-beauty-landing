import Aviso, { AvisoTexto } from "@/components/Aviso";
import Experiencia from "@/components/Experiencia";
import Galeria from "@/components/Galeria";
import Reservas from "@/components/Reservas";
import { business } from "@/data/business";
import { asset } from "@/lib/asset";

const mapaEmbed =
  "https://www.google.com/maps?q=" + encodeURIComponent(business.mapsQuery) + "&z=16&hl=es&output=embed";

const pasos = [
  {
    titulo: "Elegí servicios y horario",
    texto: "Armá tu turno en esta página, con duración y seña al instante.",
  },
  {
    titulo: `Transferí el 50% a ${business.mercadoPagoAlias}`,
    texto: "La seña confirma tu lugar. El saldo lo abonás en el estudio.",
  },
  {
    titulo: "Mandá el comprobante por WhatsApp y listo",
    texto: `Tenés ${business.depositHoldHours} horas para enviar la seña y dejar el turno confirmado.`,
  },
];

export default function Page() {
  return (
    <>
      <a href="#servicios" className="saltar">
        Ir a los tratamientos
      </a>
      <Experiencia />

      <main>
        {/* ---------- Portada ---------- */}
        <section id="inicio" className="portada">
          <header className="cabecera">
            <a href="#inicio" aria-label="MP BEAUTY, inicio" className="block">
              <img
                src={asset("images/logo-claro.webp")}
                alt="MP Beauty Studio"
                width={200}
                height={172}
                className="h-14 w-auto lg:h-20"
              />
            </a>
            <a href="#servicios" className="enlace-cabecera">
              Reservar
            </a>
          </header>

          <div className="portada-texto">
            <Aviso />
            <h1 className="titular">
              <span className="linea"><span>Tus uñas y</span></span>{" "}
              <span className="linea"><span>tu piel listas</span></span>{" "}
              <span className="linea"><em>para las fiestas</em></span>
            </h1>
          </div>

          <div className="portada-frasco" aria-hidden="true">
            <div className="halo" />
            <img
              data-frasco="portada"
              src={asset("images/frasco-cerrado.webp")}
              alt=""
              width={900}
              height={1200}
              fetchPriority="high"
              className="frasco-fijo"
            />
          </div>

          <div className="portada-accion">
            <AvisoTexto campo="bajada" className="portada-bajada" />
            <a href="#servicios" className="boton boton-claro">
              Reservá tu turno
            </a>
            <p className="portada-direccion">Alvear 1293, Villa Ballester</p>
          </div>
        </section>

        {/* ---------- Se abre el frasco ---------- */}
        <section id="escena" className="escena" aria-label="Tratamientos: uñas, rostro, pestañas y cejas">
          <div className="goteo" aria-hidden="true" />
          <div className="escena-fija">
            <p className="escena-palabras">
              <span data-palabra>Uñas,</span>
              <span data-palabra>rostro,</span>
              <span data-palabra>
                pestañas <i>y</i> cejas
              </span>
            </p>
            <div data-trazo className="trazo" aria-hidden="true">
              <img src={asset("images/trazo.webp")} alt="" width={1200} height={350} loading="lazy" />
            </div>
            <img
              src={asset("images/frasco-abierto.webp")}
              alt=""
              width={900}
              height={1200}
              loading="lazy"
              aria-hidden="true"
              className="escena-respaldo"
            />
          </div>
        </section>

        {/* ---------- Servicios, reserva y confirmación ---------- */}
        <Reservas />

        {/* ---------- Galería ---------- */}
        <Galeria />

        {/* ---------- Tres pasos ---------- */}
        <section id="pasos" className="seccion pasos">
          <div className="contenedor pasos-grilla">
            <div className="pasos-frasco" data-frasco="pasos" aria-hidden="true">
              <img
                src={asset("images/frasco-cerrado.webp")}
                alt=""
                width={900}
                height={1200}
                loading="lazy"
                className="pasos-respaldo"
              />
            </div>
            <div className="relative z-20">
              <p className="antetitulo">Cómo reservar</p>
              <h2 className="titulo">
                Tres pasos <em>y listo</em>
              </h2>
              <ol className="mt-10 lg:mt-14">
                {pasos.map((paso, i) => (
                  <li key={paso.titulo} className="paso" data-aparece>
                    <span className="paso-numero">{i + 1}</span>
                    <div>
                      <strong>{paso.titulo}</strong>
                      <p>{paso.texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ---------- Ubicación ---------- */}
        <section id="ubicacion" className="seccion oscuro ubicacion">
          <div className="contenedor ubicacion-grilla">
            <div>
              <p className="antetitulo">Dónde estamos</p>
              <h2 className="titulo">
                Villa <em>Ballester</em>
              </h2>
              <p className="ubicacion-direccion">
                Alvear 1293
                <br />
                Villa Ballester, Buenos Aires
              </p>
              <AvisoTexto campo="ubicacion" className="ubicacion-horario" />
              <div className="mt-8 flex flex-wrap gap-3">
                <a className="boton boton-claro" href={business.mapsUrl} target="_blank" rel="noopener noreferrer">
                  Cómo llegar
                </a>
                <a className="boton boton-linea" href={business.instagramUrl} target="_blank" rel="noopener noreferrer">
                  {business.instagramHandle}
                </a>
              </div>
            </div>
            <div className="mapa" data-aparece>
              <iframe
                src={mapaEmbed}
                title="Mapa: Alvear 1293, Villa Ballester"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="pie">
        <img src={asset("images/logo-claro.webp")} alt="" width={200} height={172} loading="lazy" className="h-24 w-auto" />
        <p className="pie-marca">MP BEAUTY | Citas &amp; Reservas</p>
        <a href={business.instagramUrl} target="_blank" rel="noopener noreferrer">
          {business.instagramHandle}
        </a>
        <p>Villa Ballester</p>
      </footer>
    </>
  );
}
