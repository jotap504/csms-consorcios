import { useState } from 'react';
import { Building2, CarFront, Warehouse, MessageCircle, Printer, ArrowDown, PlugZap, FileText } from 'lucide-react';
import Simulador from '../v2/Simulador.jsx';
import Calculadora from '../v2/Calculadora.jsx';
import Escena from '../v2/Escena.jsx';
import Cuestionario from '../v2/Cuestionario.jsx';
import Formulario from '../v2/Formulario.jsx';
import useAparicion from '../v2/useAparicion.js';
import { WHATSAPP, EMAIL, SERVICIOS, PASOS, waLink } from '../v2/datos.js';
import foto from '../v2/tester.webp';
import { compartirHoja } from './compartir.js';

const PERFILES = {
  vecino: { icono: CarFront, nombre: 'Soy vecino', frase: 'Quiero cargar mi auto en mi cochera', ver: 'Cuánto tarda, qué cargador y cómo pedirlo', inicial: 'cargador' },
  consorcio: { icono: Building2, nombre: 'Administro un consorcio', frase: 'Me lo están pidiendo y no sé si da la potencia', ver: 'Balanceo, costos, normas y hoja para la asamblea', inicial: 'balanceo' },
  empresa: { icono: Warehouse, nombre: 'Tengo empresa o cochera', frase: 'Necesito varios cargadores', ver: 'Calculá cuántos te entran hoy', inicial: 'balanceo' },
};

const COSTO = [
  ['Se mide antes de gastar', 'El estudio de potencia muestra qué hay libre. Así no se paga una obra que no hace falta.'],
  ['Se instala para los que faltan', 'La infraestructura troncal se hace una vez y cada cochera nueva se conecta sin volver a romper.'],
  ['Se reparte lo que ya hay', 'El balanceo usa la potencia disponible y puede evitar o postergar una ampliación.'],
];

const NORMAS = 'AEA 90364-7-722, IEC 60364-7-722, IEC 61851, conector Tipo 2 IEC 62196 y protocolo OCPP.';

const perfilInicial = () => {
  const p = new URLSearchParams(window.location.search).get('perfil');
  return Object.hasOwn(PERFILES, p) ? p : null;
};

function Testeo({ pedir }) {
  return (
    <section id="testeo" className="testeo">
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
  );
}

/* Vecino: su auto primero, despues como convencer al consorcio. */
function Vecino({ pedir }) {
  return (
    <>
      <section className="franja">
        <div className="ancho-max">
          <h2>Tu auto, tu cochera</h2>
          <p>Elegí tu auto y mirá cuánto tarda en cargar.</p>
        </div>
      </section>
      <section className="bloque">
        <div className="ancho-max">
          <Calculadora />
          <button type="button" className="boton" onClick={pedir('cargador')}><PlugZap aria-hidden="true" /> Cotizar mi cargador</button>
        </div>
      </section>
      <section className="bloque verde-suave">
        <div className="ancho-max charla">
          <div>
            <h2>¿El consorcio pregunta? Mandale esto</h2>
            <p>El mensaje ya está escrito. Elegís a quién y lo enviás.</p>
          </div>
          <div className="telefono">
            <p className="globo">Para tratar en el consorcio: cargadores para autos eléctricos en el edificio. Acá está la propuesta en una hoja.</p>
            <a className="boton boton-whatsapp" href={compartirHoja()} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Mandar al administrador</a>
            <a className="boton boton-linea" href="/v3/consorcio/"><FileText aria-hidden="true" /> Ver la hoja</a>
          </div>
        </div>
      </section>
      <section className="bloque">
        <div className="ancho-max">
          <h2 className="gigante">Si la ley sale: lo pedís al consorcio y lo pagás vos.</h2>
          <p className="nota">El proyecto tiene media sanción en la Ciudad y todavía no está vigente (al 14/12/2026). El consorcio solo podría objetarlo por motivos técnicos.</p>
        </div>
      </section>
      <Testeo pedir={pedir} />
    </>
  );
}

/* Consorcio: el problema de potencia, el camino de la obra y la hoja para la asamblea. */
function Consorcio({ pedir }) {
  return (
    <>
      <section className="bloque oscuro">
        <div className="ancho-max">
          <div className="titulo">
            <h2>El problema no es un auto. Son los que vienen después.</h2>
            <p>Probá qué pasa en tu edificio con y sin balanceo.</p>
          </div>
          <Simulador />
        </div>
      </section>
      <section className="bloque">
        <div className="ancho-max camino">
          <div>
            <h2>Del primer pedido a la primera carga</h2>
            <button type="button" className="boton" onClick={pedir('balanceo')}>Pedir propuesta para mi edificio</button>
          </div>
          <ol className="lista linea">
            {PASOS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </div>
      </section>
      <section className="bloque gris">
        <div className="ancho-max">
          <div className="titulo"><h2>El costo justo hoy, sin volver a romper mañana</h2></div>
          <div className="tres">
            {COSTO.map(([t, d]) => <article key={t}><h3>{t}</h3><p>{d}</p></article>)}
          </div>
          <p className="normas"><b>Normas con las que trabajamos:</b> {NORMAS}</p>
        </div>
      </section>
      <section className="bloque oscuro">
        <div className="ancho-max asamblea">
          <a className="papel" href="/v3/consorcio/" aria-label="Ver la hoja para la asamblea">
            <img src="/logo.png" alt="" />
            <b>Cargadores para autos eléctricos en nuestro edificio</b>
            <span>Qué se hace</span><i /><i /><i />
            <span>Por qué no se cae la luz</span><i /><i />
            <span>Qué tiene que decidir la asamblea</span><i /><i /><i />
          </a>
          <div>
            <h2>Llevá la asamblea resuelta</h2>
            <p>Una hoja con qué se instala, por qué no se cae la luz y qué hay que votar.</p>
            <div className="acciones">
              <a className="boton boton-claro" href="/v3/consorcio/"><Printer aria-hidden="true" /> Descargar la hoja</a>
              <a className="boton boton-whatsapp" href={compartirHoja()} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Mandar a los vecinos</a>
            </div>
          </div>
        </div>
      </section>
      <section className="bloque">
        <div className="ancho-max">
          <div className="titulo">
            <h2>Ley de cargadores: media sanción</h2>
            <p><b>Todavía no está vigente.</b> Si se aprueba, en la Ciudad:</p>
          </div>
          <div className="tres">
            <article><h3>Edificios nuevos</h3><p>Todas las cocheras residenciales preparadas para cargar.</p></article>
            <article><h3>Edificios actuales</h3><p>Adaptarse es voluntario, salvo que se renueve toda la instalación eléctrica.</p></article>
            <article><h3>Cargadores de vecinos</h3><p>Los piden al consorcio y los pagan ellos. Solo se pueden objetar por motivos técnicos.</p></article>
          </div>
          <p className="nota">
            Al 14/12/2026, puede cambiar. Fuentes:{' '}
            <a href="https://www.infobae.com/politica/2026/12/11/la-legislatura-portena-tratara-un-proyecto-que-propone-preparar-las-cocheras-de-los-edificios-para-los-autos-electricos/" target="_blank" rel="noreferrer">Infobae</a> y{' '}
            <a href="https://parabrisas.perfil.com/noticias/autos/los-edificios-de-buenos-aires-deberan-prepararse-para-instalar-cargadores-de-autos-electricos-ley.phtml" target="_blank" rel="noreferrer">Parabrisas</a>.
          </p>
        </div>
      </section>
    </>
  );
}

/* Empresa: cuenta rapida de cuantos autos entran. */
function Cupo() {
  const [contratada, setContratada] = useState(80);
  const [pico, setPico] = useState(45);
  const libre = Math.max(0, contratada - pico);
  return (
    <div className="cupo">
      <div className="cupo-controles">
        <label className="campo">
          <span>Potencia contratada: <b>{contratada} kW</b></span>
          <input type="range" min="20" max="300" step="5" value={contratada} onChange={(e) => setContratada(Number(e.target.value))} />
        </label>
        <label className="campo">
          <span>Tu consumo más alto: <b>{pico} kW</b></span>
          <input type="range" min="0" max="300" step="5" value={pico} onChange={(e) => setPico(Number(e.target.value))} />
        </label>
        <p>Quedan <b>{libre} kW</b> libres.</p>
      </div>
      <div className="cupo-numeros" aria-live="polite">
        <div><strong>{Math.floor(libre / 7.4)}</strong><span>autos a la vez sin balanceo, a 7,4 kW fijos</span></div>
        <div className="destacado"><strong>{Math.floor(libre / 3.7)}</strong><span>autos a la vez con balanceo, bajando hasta 3,7 kW cada uno</span></div>
      </div>
      <p className="nota">Cuenta orientativa. El número real sale del estudio de potencia.</p>
    </div>
  );
}

function Empresa({ pedir }) {
  return (
    <>
      <section className="bloque naranja-suave">
        <div className="ancho-max">
          <div className="titulo">
            <h2>¿Cuántos autos pueden cargar hoy?</h2>
            <p>Mové las dos barras con los datos de tu factura de luz.</p>
          </div>
          <Cupo />
          <button type="button" className="boton" onClick={pedir('estudio')}>Confirmarlo con un estudio</button>
        </div>
      </section>
      <section className="casos">
        <article><h3>Cochera comercial</h3><p>Medición por usuario, para cobrar a cada uno lo que carga.</p><button type="button" onClick={pedir('balanceo')}>Pedir propuesta</button></article>
        <article><h3>Flota propia</h3><p>Los vehículos cargan de noche repartiendo la potencia libre.</p><button type="button" onClick={pedir('balanceo')}>Pedir propuesta</button></article>
        <article><h3>Clientes y empleados</h3><p>Uno o dos puntos para empezar, ampliables después.</p><button type="button" onClick={pedir('cargador')}>Cotizar cargador</button></article>
      </section>
      <section className="bloque oscuro">
        <div className="ancho-max">
          <div className="titulo"><h2>El costo justo hoy, preparado para crecer</h2></div>
          <div className="tres claro">
            {COSTO.map(([t, d]) => <article key={t}><h3>{t}</h3><p>{d}</p></article>)}
          </div>
          <p className="normas"><b>Normas con las que trabajamos:</b> {NORMAS}</p>
        </div>
      </section>
      <Testeo pedir={pedir} />
    </>
  );
}

const VISTAS = { vecino: Vecino, consorcio: Consorcio, empresa: Empresa };

export default function App() {
  const [perfil, setPerfil] = useState(perfilInicial);
  const [servicio, setServicio] = useState(() => PERFILES[perfilInicial()]?.inicial ?? 'balanceo');
  const [preguntando, setPreguntando] = useState(null);
  useAparicion(perfil);
  const Vista = perfil && VISTAS[perfil];
  const origen = perfil ? `v3 ${perfil}` : 'v3';

  const elegir = (id) => {
    setPerfil(id);
    setServicio(PERFILES[id].inicial);
    // Queda en la URL para poder mandar el link ya filtrado.
    window.history.replaceState(null, '', `?perfil=${id}`);
    requestAnimationFrame(() => document.getElementById('elegir').scrollIntoView());
  };
  const pedir = (id) => () => {
    setServicio(id);
    setPreguntando(id);
  };

  return (
    <>
      <header className="barra">
        <a href="#inicio" className="marca"><img src="/logo.png" alt="BILON Smart Buildings" /></a>
        <a className="boton boton-chico" href="#contacto">Consultar</a>
      </header>

      <main>
        <section id="inicio" className="apertura">
          <div>
            <h1>Autos eléctricos en tu edificio, sin quedarte sin luz</h1>
            <p>Estudiamos la instalación, ponemos los cargadores y repartimos la energía. En CABA y GBA.</p>
            <a className="boton boton-claro" href="#elegir">Elegí quién sos <ArrowDown aria-hidden="true" /></a>
          </div>
          <Escena />
        </section>

        <section id="elegir" className={`elegir${perfil ? ' compacto' : ''}`}>
          <h2>¿Quién sos?</h2>
          <div role="group" aria-label="¿Quién sos?">
            {Object.entries(PERFILES).map(([id, p]) => (
              <button key={id} type="button" className={`opcion opcion-${id}`} aria-pressed={perfil === id} onClick={() => elegir(id)}>
                <p.icono aria-hidden="true" />
                <b>{p.nombre}</b>
                <span>{p.frase}</span>
                <small>{p.ver}</small>
              </button>
            ))}
          </div>
        </section>

        {Vista && <div key={perfil} className={`vista tema-${perfil}`}><Vista pedir={pedir} /></div>}

        <section id="contacto" className="bloque gris">
          <div className="ancho-max contacto">
            <div>
              <h2>Contanos qué necesitás</h2>
              <p>Si preferís, escribinos directo.</p>
              <a className="boton boton-linea" href={waLink(servicio)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Escribir por WhatsApp</a>
              <p><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            </div>
            <Formulario servicio={servicio} setServicio={setServicio} origen={origen} />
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
          origen={origen}
          alCerrar={() => setPreguntando(null)}
        />
      )}

      <a className="wa-flotante" href={waLink(servicio)} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp"><MessageCircle aria-hidden="true" /></a>
    </>
  );
}
