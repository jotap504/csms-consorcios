import { useEffect, useState } from 'react';
import { Gauge, PlugZap, Split, ClipboardCheck, MessageCircle, Check } from 'lucide-react';
import Simulador from './Simulador.jsx';
import Calculadora from './Calculadora.jsx';
import Escena from './Escena.jsx';
import Cuestionario from './Cuestionario.jsx';
import foto from './tester.webp';

const WHATSAPP = '5491167258498';
const EMAIL = 'bilonpresupuestos@gmail.com';

const SERVICIOS = [
  { id: 'balanceo', icono: Split, situacion: 'Somos varios y la potencia no alcanza', nombre: 'Balanceo de carga para edificios, cocheras y empresas', accion: 'Pedir propuesta' },
  { id: 'estudio', icono: Gauge, situacion: 'No sé si mi edificio aguanta', nombre: 'Estudio de potencia', accion: 'Pedir estudio' },
  { id: 'cargador', icono: PlugZap, situacion: 'Quiero un cargador en mi casa o cochera', nombre: 'Cargadores, con o sin balanceo', accion: 'Cotizar cargador' },
  { id: 'testeo', icono: ClipboardCheck, situacion: 'Mi wallbox no funciona o funciona mal', nombre: 'Diagnóstico de fallas en wallbox', accion: 'Pedir diagnóstico' },
];

const waLink = (servicio) => {
  const s = SERVICIOS.find((x) => x.id === servicio);
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola BILON, quiero consultar por: ${s.nombre}.`)}`;
};

const PASOS = [
  ['Estudio de potencia', 'Medimos cuánto consume el edificio y cuánto queda libre para cargar autos.'],
  ['Infraestructura troncal', 'Dejamos la instalación lista para sumar cocheras sin volver a romper.'],
  ['Medición por usuario', 'Cada uno paga lo que consume, sin cargarlo a las expensas comunes.'],
  ['Balanceo en tiempo real', 'La potencia libre se reparte sola entre los autos conectados, con respaldo 4G.'],
];

const PATENTADOS = [['2024', 500, '500'], ['2025', 1300, '1.300'], ['2026, parcial', 6700, '6.700']];

// Anima cada bloque [data-anim] cuando entra en pantalla. Sin JS, todo queda visible.
function useAparicion() {
  useEffect(() => {
    const io = new IntersectionObserver((entradas) => {
      entradas.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.classList.remove('oculto');
        io.unobserve(e.target);
      });
    }, { threshold: 0.2 });
    document.querySelectorAll('[data-anim]').forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add('oculto');
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, []);
}

function Formulario({ servicio, setServicio }) {
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '', edificio: '', ubicacion: '', mensaje: '' });
  const [estado, setEstado] = useState('inicial');
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  const enviar = async (e) => {
    e.preventDefault();
    setEstado('enviando');
    const s = SERVICIOS.find((x) => x.id === servicio);
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: form.nombre,
          email: form.email,
          edificio: form.edificio,
          ubicacion: form.ubicacion,
          mensaje: `[Web v2] Servicio: ${s.nombre}. Teléfono: ${form.telefono || '-'}. ${form.mensaje}`,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      window.gtag?.('event', 'generate_lead', { servicio });
      setEstado('enviado');
    } catch {
      setEstado('error');
    }
  };

  if (estado === 'enviado') {
    return (
      <div className="form form-ok" role="status">
        <Check aria-hidden="true" />
        <h3>Recibimos tu consulta</h3>
        <p>Te respondemos a {form.email}.</p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={enviar}>
      <label className="ancho">Qué necesitás
        <select value={servicio} onChange={(e) => setServicio(e.target.value)}>
          {SERVICIOS.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
      </label>
      <label>Nombre<input required autoComplete="name" {...campo('nombre')} /></label>
      <label>Email<input required type="email" autoComplete="email" {...campo('email')} /></label>
      <label>Teléfono<input type="tel" autoComplete="tel" {...campo('telefono')} /></label>
      <label>Edificio o empresa<input {...campo('edificio')} /></label>
      <label className="ancho">Barrio o localidad<input {...campo('ubicacion')} /></label>
      <label className="ancho">Contanos tu caso (opcional)<textarea rows="3" {...campo('mensaje')} /></label>
      {estado === 'error' && <p className="form-error ancho" role="alert">No se pudo enviar. Probá de nuevo o escribinos por WhatsApp.</p>}
      <button className="boton ancho" type="submit" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar consulta'}</button>
    </form>
  );
}

export default function App() {
  const [servicio, setServicio] = useState('balanceo');
  const [preguntando, setPreguntando] = useState(null);
  useAparicion();
  // Cada botón abre las preguntas de su servicio; el formulario de abajo queda preseleccionado.
  const pedir = (id) => () => {
    setServicio(id);
    setPreguntando(id);
  };

  return (
    <>
      <header className="barra">
        <a href="#inicio" className="marca"><img src="/logo.png" alt="BILON Smart Buildings" /></a>
        <nav aria-label="Secciones">
          <a href="#balanceo">Balanceo</a>
          <a href="#calculadora">Calculadora</a>
          <a href="#testeo">Diagnóstico</a>
          <a href="#ley">Proyecto de ley</a>
        </nav>
        <a className="boton boton-chico" href="#contacto">Consultar</a>
      </header>

      <main>
        <section id="inicio" className="portada">
          <div className="portada-texto">
            <h1>Cargá tu auto eléctrico en el edificio sin quedarte sin potencia</h1>
            <p>Estudiamos la instalación, ponemos los cargadores y repartimos la energía entre todos. En CABA y GBA.</p>
            <h2 className="solo-lectores">Qué podés pedir</h2>
            <ul className="pedidos">
              {SERVICIOS.map((s) => (
                <li key={s.id} className={s.id === 'balanceo' ? 'principal' : ''}>
                  <button type="button" onClick={pedir(s.id)}>
                    <s.icono aria-hidden="true" />
                    <span><b>{s.situacion}</b><small>{s.nombre}</small></span>
                    <em>{s.accion}</em>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Escena />
        </section>

        <a className="aviso" href="#ley">
          <b>Media sanción en la Ciudad:</b> los edificios nuevos tendrían que quedar preparados para cargar en todas las cocheras. <u>Qué cambia para tu consorcio</u>
        </a>

        <section id="balanceo" className="bloque oscuro">
          <div className="ancho-max">
            <div className="titulo">
              <h2>El problema no es un auto. Son los que vienen después.</h2>
              <p>El balanceo de carga es lo que nos diferencia: mide lo que el edificio está usando y reparte solo lo que sobra. Probalo.</p>
            </div>
            <Simulador />
            <ol className="pasos" data-anim="pasos">
              {PASOS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
            </ol>
            <button type="button" className="boton boton-claro" onClick={pedir('balanceo')}>Pedir propuesta para mi edificio</button>
          </div>
        </section>

        <section id="calculadora" className="bloque gris">
          <div className="ancho-max">
            <div className="titulo">
              <h2>¿Cuánto tarda en cargar tu auto?</h2>
              <p>Elegí tu auto, cuánta batería tiene y con qué lo vas a enchufar.</p>
            </div>
            <Calculadora />
            <button type="button" className="boton" onClick={pedir('cargador')}>Cotizar el cargador</button>
          </div>
        </section>

        <section className="bloque">
          <div className="ancho-max dos" data-anim="listas">
            <article>
              <h2>Estudio de potencia</h2>
              <p>Antes de comprar nada, medimos. Sabés cuánta potencia hay libre, cuántos autos entran hoy y qué habría que cambiar para sumar más.</p>
              <ul className="lista">
                <li>Consumo real del edificio, cochera o empresa</li>
                <li>Potencia disponible para carga</li>
                <li>Informe con las alternativas técnicas</li>
              </ul>
              <button type="button" className="boton boton-linea" onClick={pedir('estudio')}>Pedir estudio</button>
            </article>
            <article>
              <h2>Cargadores, con o sin balanceo</h2>
              <p>Si es un solo auto y la instalación lo permite, no hace falta un sistema completo. Instalamos el cargador y queda listo.</p>
              <ul className="lista">
                <li>Wallbox de 3,7 a 22 kW</li>
                <li>Para casas, cocheras particulares y empresas</li>
                <li>Se puede sumar al balanceo más adelante, según el equipo</li>
              </ul>
              <button type="button" className="boton boton-linea" onClick={pedir('cargador')}>Cotizar cargador</button>
            </article>
          </div>
        </section>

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

        <section id="ley" className="bloque gris">
          <div className="ancho-max">
            <div className="titulo">
              <h2>Buenos Aires quiere edificios preparados para autos eléctricos</h2>
              <p>En diciembre de 2026 la Legislatura porteña aprobó el proyecto en primera lectura, con 54 votos a favor y ninguno en contra. <b>Todavía no es ley ni está vigente.</b></p>
            </div>
            <ol className="tramite" data-anim="tramite">
              <li className="hecho"><b>Primera lectura</b><span>Aprobada</span></li>
              <li><b>Audiencia pública</b><span>Pendiente</span></li>
              <li><b>Segunda lectura</b><span>Pendiente</span></li>
            </ol>
            <figure className="patentados" data-anim="barras">
              <figcaption><h3>Autos 100 % eléctricos patentados en Argentina</h3><p>Cifras citadas al tratar el proyecto en la Legislatura.</p></figcaption>
              <ul>
                {PATENTADOS.map(([anio, valor, texto]) => (
                  <li key={anio}><b>{texto}</b><i style={{ height: `${(valor / 6700) * 140}px` }} /><span>{anio}</span></li>
                ))}
              </ul>
            </figure>
            <div className="tres">
              <article>
                <h3>Edificios nuevos</h3>
                <p>Los residenciales tendrían que incluir la preinstalación eléctrica en el 100 % de las cocheras. En los no residenciales con más de 10 lugares, el alcance lo fijaría la reglamentación.</p>
              </article>
              <article>
                <h3>Edificios ya construidos</h3>
                <p>Adaptarse sería voluntario, salvo que se renueve por completo la instalación eléctrica. El proyecto prevé incentivos para los consorcios que se adelanten.</p>
              </article>
              <article>
                <h3>Si querés tu propio cargador</h3>
                <p>Lo pedirías a la administración, que tendría 30 días hábiles para entregar un Informe de Capacidad Eléctrica. Después presentás un proyecto firmado por un profesional, y las objeciones solo podrían ser técnicas. Los costos y el consumo corren por tu cuenta.</p>
              </article>
            </div>
            <div className="ley-cta">
              <p>El punto de partida es saber cuánta potencia tiene tu edificio. Eso lo podemos medir hoy, sin esperar a la ley.</p>
              <button type="button" className="boton" onClick={pedir('estudio')}>Pedir estudio de potencia</button>
            </div>
            <p className="nota">
              Resumen informativo al 14 de diciembre de 2026; el texto puede cambiar antes de la sanción. Fuentes:{' '}
              <a href="https://www.infobae.com/politica/2026/12/11/la-legislatura-portena-tratara-un-proyecto-que-propone-preparar-las-cocheras-de-los-edificios-para-los-autos-electricos/" target="_blank" rel="noreferrer">Infobae</a> y{' '}
              <a href="https://parabrisas.perfil.com/noticias/autos/los-edificios-de-buenos-aires-deberan-prepararse-para-instalar-cargadores-de-autos-electricos-ley.phtml" target="_blank" rel="noreferrer">Parabrisas</a>.
            </p>
          </div>
        </section>

        <section id="contacto" className="bloque">
          <div className="ancho-max contacto">
            <div>
              <h2>Contanos qué necesitás</h2>
              <p>Si preferís, escribinos directo.</p>
              <a className="boton boton-linea" href={waLink(servicio)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Escribir por WhatsApp</a>
              <p><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            </div>
            <Formulario servicio={servicio} setServicio={setServicio} />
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
          alCerrar={() => setPreguntando(null)}
        />
      )}

      <a className="wa-flotante" href={waLink(servicio)} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp"><MessageCircle aria-hidden="true" /></a>
    </>
  );
}
