import { useState } from 'react';
import { MessageCircle, Printer } from 'lucide-react';
import Simulador from '../v2/Simulador.jsx';
import Calculadora from '../v2/Calculadora.jsx';
import Escena from '../v2/Escena.jsx';
import Cuestionario from '../v2/Cuestionario.jsx';
import Formulario from '../v2/Formulario.jsx';
import useAparicion from '../v2/useAparicion.js';
import { WHATSAPP, EMAIL, SERVICIOS, PASOS, waLink } from '../v2/datos.js';
import foto from '../v2/tester.webp';
import { compartirHoja } from './compartir.js';

// Cada perfil ve solo sus secciones, en este orden.
const PERFILES = {
  vecino: {
    boton: 'Soy vecino',
    titulo: 'Cargá tu auto en tu cochera, sin dejar sin luz al edificio',
    bajada: 'Te cotizamos el cargador y te damos la hoja para llevar al consorcio. En CABA y GBA.',
    pedidos: ['cargador', 'estudio', 'testeo'],
    secciones: ['calculadora', 'hoja', 'ley', 'testeo'],
    inicial: 'cargador',
  },
  consorcio: {
    boton: 'Administro un consorcio',
    titulo: 'Preparamos tu edificio para los autos eléctricos que van a llegar',
    bajada: 'Medimos, dejamos la instalación lista para crecer y repartimos la potencia entre todos. En CABA y GBA.',
    pedidos: ['balanceo', 'estudio', 'testeo'],
    secciones: ['balanceo', 'costo', 'hoja', 'ley'],
    inicial: 'balanceo',
  },
  empresa: {
    boton: 'Tengo una empresa o cochera',
    titulo: 'Sumá cargadores a tu cochera sin pasarte de la potencia contratada',
    bajada: 'Estudio, instalación y balanceo de carga para empresas y cocheras. En CABA y GBA.',
    pedidos: ['balanceo', 'estudio', 'cargador', 'testeo'],
    secciones: ['balanceo', 'costo', 'testeo'],
    inicial: 'balanceo',
  },
};

const COSTO = [
  ['Se mide antes de gastar', 'El estudio de potencia muestra qué hay libre. Así no se paga una obra o una ampliación que no hace falta.'],
  ['Se instala pensando en los que faltan', 'La infraestructura troncal se hace una vez y cada cochera nueva se conecta sin volver a romper.'],
  ['Se reparte lo que ya hay', 'El balanceo usa la potencia disponible del edificio y puede evitar o postergar una ampliación.'],
];

const NORMAS = [
  ['AEA 90364-7-722', 'Instalación para vehículos eléctricos en Argentina'],
  ['IEC 60364-7-722', 'Su par internacional'],
  ['IEC 61851', 'Modos de carga del vehículo'],
  ['IEC 62196 Tipo 2', 'Conector'],
  ['OCPP', 'Comunicación abierta entre cargador y sistema'],
];

const perfilInicial = () => {
  const p = new URLSearchParams(window.location.search).get('perfil');
  return Object.hasOwn(PERFILES, p) ? p : 'consorcio';
};

export default function App() {
  const [perfil, setPerfil] = useState(perfilInicial);
  const datos = PERFILES[perfil];
  const [servicio, setServicio] = useState(datos.inicial);
  const [preguntando, setPreguntando] = useState(null);
  useAparicion(perfil);

  const elegir = (id) => {
    setPerfil(id);
    setServicio(PERFILES[id].inicial);
    // Queda en la URL para poder mandar el link ya filtrado.
    window.history.replaceState(null, '', `?perfil=${id}`);
  };
  const pedir = (id) => () => {
    setServicio(id);
    setPreguntando(id);
  };

  const secciones = {
    balanceo: (
      <section key="balanceo" id="balanceo" className="bloque oscuro">
        <div className="ancho-max">
          <div className="titulo">
            <h2>El problema no es un auto. Son los que vienen después.</h2>
            <p>El balanceo de carga mide lo que se está usando y reparte solo lo que sobra. Probalo.</p>
          </div>
          <Simulador />
          <ol className="pasos" data-anim="pasos">
            {PASOS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
          <button type="button" className="boton boton-claro" onClick={pedir('balanceo')}>Pedir propuesta</button>
        </div>
      </section>
    ),
    costo: (
      <section key="costo" id="costo" className="bloque">
        <div className="ancho-max">
          <div className="titulo">
            <h2>El costo justo hoy, sin volver a romper mañana</h2>
          </div>
          <div className="tres">
            {COSTO.map(([t, d]) => <article key={t}><h3>{t}</h3><p>{d}</p></article>)}
          </div>
          <h3 className="normas-titulo">Normas con las que trabajamos</h3>
          <dl className="normas">
            {NORMAS.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}
          </dl>
          <button type="button" className="boton" onClick={pedir('estudio')}>Pedir estudio de potencia</button>
        </div>
      </section>
    ),
    hoja: (
      <section key="hoja" id="consorcio" className="bloque gris">
        <div className="ancho-max">
          <div className="titulo">
            <h2>{perfil === 'vecino' ? 'Llevalo a tu consorcio' : 'Para tratar en la asamblea'}</h2>
            <p>Una hoja con qué se instala, por qué no se cae la luz y qué hay que decidir.</p>
          </div>
          <div className="acciones">
            <a className="boton" href="/v3/consorcio/"><Printer aria-hidden="true" /> Ver y descargar la hoja</a>
            <a className="boton boton-whatsapp" href={compartirHoja()} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> {perfil === 'vecino' ? 'Mandar al administrador' : 'Mandar a los vecinos'}</a>
          </div>
        </div>
      </section>
    ),
    calculadora: (
      <section key="calculadora" id="calculadora" className="bloque">
        <div className="ancho-max">
          <div className="titulo">
            <h2>¿Cuánto tarda en cargar tu auto?</h2>
            <p>Elegí tu auto, cuánta batería tiene y con qué lo vas a enchufar.</p>
          </div>
          <Calculadora />
          <button type="button" className="boton" onClick={pedir('cargador')}>Cotizar el cargador</button>
        </div>
      </section>
    ),
    testeo: (
      <section key="testeo" id="testeo" className="testeo">
        <figure data-anim="foto"><img src={foto} alt="Tomas del equipo de prueba para conectores de carga" loading="lazy" width="1024" height="1024" /></figure>
        <div>
          <h2>¿Tu wallbox no funciona o funciona mal?</h2>
          <p>Tenemos herramientas especializadas para diagnosticar la falla. Probamos el cargador sin necesidad de tener el auto.</p>
          <ul className="lista">
            <li>No inicia la carga</li>
            <li>La carga se corta antes de terminar</li>
            <li>Carga más lento de lo esperado</li>
            <li>Cargadores con conector Tipo 2 o Tesla</li>
          </ul>
          <button type="button" className="boton" onClick={pedir('testeo')}>Pedir diagnóstico</button>
        </div>
      </section>
    ),
    ley: (
      <section key="ley" id="ley" className="bloque">
        <div className="ancho-max">
          <div className="titulo">
            <h2>Ley de cargadores: media sanción</h2>
            <p><b>Todavía no está vigente.</b> Si se aprueba, en la Ciudad:</p>
          </div>
          <div className="tres">
            <article><h3>Edificios nuevos</h3><p>Todas las cocheras residenciales preparadas para cargar.</p></article>
            <article><h3>Edificios actuales</h3><p>Adaptarse es voluntario, salvo que se renueve toda la instalación eléctrica.</p></article>
            <article><h3>Tu cargador</h3><p>Lo pedís al consorcio y lo pagás vos. Solo pueden objetarlo por motivos técnicos.</p></article>
          </div>
          <p className="nota">
            Al 14/12/2026, puede cambiar. Fuentes:{' '}
            <a href="https://www.infobae.com/politica/2026/12/11/la-legislatura-portena-tratara-un-proyecto-que-propone-preparar-las-cocheras-de-los-edificios-para-los-autos-electricos/" target="_blank" rel="noreferrer">Infobae</a> y{' '}
            <a href="https://parabrisas.perfil.com/noticias/autos/los-edificios-de-buenos-aires-deberan-prepararse-para-instalar-cargadores-de-autos-electricos-ley.phtml" target="_blank" rel="noreferrer">Parabrisas</a>.
          </p>
        </div>
      </section>
    ),
  };

  return (
    <>
      <header className="barra">
        <a href="#inicio" className="marca"><img src="/logo.png" alt="BILON Smart Buildings" /></a>
        <a className="boton boton-chico" href="#contacto">Consultar</a>
      </header>

      <main>
        <div className="perfiles" role="group" aria-label="¿Quién sos?">
          {Object.entries(PERFILES).map(([id, p]) => (
            <button key={id} type="button" aria-pressed={perfil === id} onClick={() => elegir(id)}>{p.boton}</button>
          ))}
        </div>

        <section id="inicio" className="portada">
          <div className="portada-texto">
            <h1>{datos.titulo}</h1>
            <p>{datos.bajada}</p>
            <h2 className="solo-lectores">Qué podés pedir</h2>
            <ul className="pedidos" key={perfil}>
              {datos.pedidos.map((id, i) => {
                const s = SERVICIOS.find((x) => x.id === id);
                return (
                  <li key={id} className={i === 0 ? 'principal' : ''}>
                    <button type="button" onClick={pedir(id)}>
                      <s.icono aria-hidden="true" />
                      <span><b>{s.situacion}</b><small>{s.nombre}</small></span>
                      <em>{s.accion}</em>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <Escena />
        </section>

        {datos.secciones.map((id) => secciones[id])}

        <section id="contacto" className="bloque gris">
          <div className="ancho-max contacto">
            <div>
              <h2>Contanos qué necesitás</h2>
              <p>Si preferís, escribinos directo.</p>
              <a className="boton boton-linea" href={waLink(servicio)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Escribir por WhatsApp</a>
              <p><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            </div>
            <Formulario servicio={servicio} setServicio={setServicio} origen={`v3 ${perfil}`} />
          </div>
        </section>
      </main>

      <footer className="pie">
        <img src="/logo-dark.png" alt="BILON Smart Buildings" />
        <p>Av. San Martín 5060, CABA. Atendemos CABA y GBA.</p>
        <p>
          <a href="https://instagram.com/bilonsmart" target="_blank" rel="noreferrer">Instagram</a>
          <a href="https://linkedin.com/company/bilon-smart-buildings" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="https://tiktok.com/@bilonsmartbuildings" target="_blank" rel="noreferrer">TikTok</a>
          <a href="/login">Acceso clientes</a>
        </p>
      </footer>

      {preguntando && (
        <Cuestionario
          key={preguntando}
          servicio={preguntando}
          titulo={SERVICIOS.find((s) => s.id === preguntando).nombre}
          whatsapp={WHATSAPP}
          origen={`v3 ${perfil}`}
          alCerrar={() => setPreguntando(null)}
        />
      )}

      <a className="wa-flotante" href={waLink(servicio)} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp"><MessageCircle aria-hidden="true" /></a>
    </>
  );
}
