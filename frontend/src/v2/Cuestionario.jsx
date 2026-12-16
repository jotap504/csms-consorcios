// Preguntas previas por servicio, para que el vendedor sepa por dónde arrancar.
import { useEffect, useRef, useState } from 'react';
import { Check, MessageCircle, X } from 'lucide-react';

const LUGAR = { id: 'lugar', texto: '¿Dónde es?', opciones: ['Edificio residencial', 'Cochera', 'Empresa', 'Casa'] };
const COCHERAS = { id: 'cocheras', texto: '¿Cuántas cocheras hay en total?', numero: true };
const INTERESADOS = { id: 'interesados', texto: '¿Cuántos autos eléctricos o híbridos enchufables hay o quieren sumarse?', numero: true };

const PREGUNTAS = {
  balanceo: [
    LUGAR,
    { id: 'rol', texto: '¿Cuál es tu rol?', opciones: ['Propietario o inquilino', 'Consorcio o administración', 'Desarrolladora', 'Empresa'] },
    COCHERAS,
    INTERESADOS,
    { id: 'cargadores', texto: '¿Ya hay cargadores instalados?', opciones: ['No', 'Sí, uno', 'Sí, varios'] },
  ],
  estudio: [
    LUGAR,
    COCHERAS,
    INTERESADOS,
    { id: 'suministro', texto: '¿Qué suministro eléctrico tiene?', opciones: ['Monofásico', 'Trifásico', 'No sé'] },
    { id: 'objetivo', texto: '¿Para qué necesitás el estudio?', opciones: ['Instalar el primer cargador', 'Sumar más autos', 'Pedirlo al consorcio', 'Obra nueva'] },
  ],
  cargador: [
    LUGAR,
    { id: 'auto', texto: '¿Qué auto tenés?', opciones: ['Híbrido enchufable', '100 % eléctrico', 'Todavía no tengo'] },
    { id: 'modelo', texto: 'Marca y modelo del auto', opcional: true },
    { id: 'potencia', texto: '¿Qué cargador te interesa?', opciones: ['3,7 kW', '7,4 kW', '11 kW trifásico', 'No sé'] },
    { id: 'distancia', texto: '¿Qué distancia hay del tablero a la cochera?', opciones: ['Menos de 10 m', '10 a 30 m', 'Más de 30 m', 'No sé'] },
  ],
  testeo: [
    { id: 'wallbox', texto: 'Marca y modelo del wallbox', opcional: true },
    { id: 'falla', texto: '¿Qué le pasa?', opciones: ['No inicia la carga', 'Se corta', 'Carga lento', 'Salta la térmica o el disyuntor', 'Otra cosa'] },
    { id: 'conector', texto: '¿Qué conector tiene?', opciones: ['Tipo 2', 'Tesla', 'No sé'] },
    { id: 'desde', texto: '¿Desde cuándo falla?', opciones: ['Desde que se instaló', 'Empezó hace poco', 'Pasa a veces'] },
    LUGAR,
  ],
};

const RESUMEN = { lugar: 'Lugar', rol: 'Rol', cocheras: 'Cocheras en total', interesados: 'Autos eléctricos o PHEV', cargadores: 'Cargadores instalados', suministro: 'Suministro', objetivo: 'Objetivo', auto: 'Auto', modelo: 'Modelo del auto', potencia: 'Cargador', distancia: 'Tablero a cochera', wallbox: 'Wallbox', falla: 'Falla', conector: 'Conector', desde: 'Desde cuándo' };

function Pregunta({ p, valor, cambiar }) {
  if (p.opciones) {
    return (
      <fieldset className="opciones">
        <legend>{p.texto}</legend>
        {p.opciones.map((o) => (
          <label key={o}><input type="radio" name={p.id} value={o} required checked={valor === o} onChange={() => cambiar(o)} /><span>{o}</span></label>
        ))}
      </fieldset>
    );
  }
  return (
    <label className="suelta">{p.texto}{p.opcional && ' (opcional)'}
      <input
        name={p.id} value={valor || ''} onChange={(e) => cambiar(e.target.value)} required={!p.opcional}
        {...(p.numero ? { type: 'number', min: 0, max: 5000, inputMode: 'numeric' } : { maxLength: 80 })}
      />
    </label>
  );
}

export default function Cuestionario({ servicio, titulo, whatsapp, alCerrar, origen = 'v2' }) {
  const dialogo = useRef(null);
  const [paso, setPaso] = useState(1);
  const [respuestas, setRespuestas] = useState({});
  const [datos, setDatos] = useState({ nombre: '', ubicacion: '', email: '', telefono: '', comentario: '' });
  const [estado, setEstado] = useState('inicial');
  const preguntas = PREGUNTAS[servicio];

  useEffect(() => {
    if (!dialogo.current.open) dialogo.current.showModal();
  }, []);
  // Al cambiar de paso, el foco y el scroll vuelven arriba.
  useEffect(() => {
    dialogo.current.querySelector('h2').focus({ preventScroll: true });
    dialogo.current.scrollTop = 0;
  }, [paso, estado === 'enviado']); // eslint-disable-line react-hooks/exhaustive-deps

  const campo = (k) => ({ name: k, value: datos[k], maxLength: k === 'comentario' ? 600 : 80, onChange: (e) => setDatos({ ...datos, [k]: e.target.value }) });
  const lineas = () => [
    ...preguntas.filter((p) => respuestas[p.id]).map((p) => `${RESUMEN[p.id]}: ${respuestas[p.id]}`),
    ...(datos.comentario.trim() ? [`Comentario: ${datos.comentario.trim()}`] : []),
  ];

  const porWhatsapp = (form) => {
    form.elements.email.required = false;
    if (!form.reportValidity()) return;
    const texto = [`Hola BILON, soy ${datos.nombre}, de ${datos.ubicacion}.`, `Consulta: ${titulo}`, ...lineas().map((l) => `- ${l}`)].join('\n');
    window.gtag?.('event', 'generate_lead', { servicio, canal: 'whatsapp' });
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };

  const porFormulario = async (form) => {
    form.elements.email.required = true;
    if (!form.reportValidity()) return;
    setEstado('enviando');
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: datos.nombre,
          email: datos.email,
          edificio: respuestas.lugar,
          cocheras: respuestas.cocheras,
          ubicacion: datos.ubicacion,
          mensaje: `[Web ${origen}] Servicio: ${titulo}. Teléfono: ${datos.telefono || '-'}. ${lineas().join(' | ')}`,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      window.gtag?.('event', 'generate_lead', { servicio, canal: 'formulario' });
      setEstado('enviado');
    } catch {
      setEstado('error');
    }
  };

  return (
    <dialog ref={dialogo} className="cuestionario" aria-labelledby="cuestionario-titulo" onClose={alCerrar}>
      <header>
        <p>{estado === 'enviado' ? titulo : `${titulo}. Paso ${paso} de 2`}</p>
        <button type="button" onClick={() => dialogo.current.close()} aria-label="Cerrar"><X aria-hidden="true" /></button>
      </header>

      {estado === 'enviado' ? (
        <div className="enviado" role="status">
          <Check aria-hidden="true" />
          <h2 id="cuestionario-titulo" tabIndex="-1">Recibimos tu consulta</h2>
          <p>Te respondemos a {datos.email}.</p>
          <button type="button" className="boton" onClick={() => dialogo.current.close()}>Listo</button>
        </div>
      ) : paso === 1 ? (
        <form key="preguntas" className="form" onSubmit={(e) => { e.preventDefault(); setPaso(2); }}>
          <h2 id="cuestionario-titulo" className="ancho" tabIndex="-1">Contanos cómo es</h2>
          {preguntas.map((p) => <Pregunta key={p.id} p={p} valor={respuestas[p.id]} cambiar={(v) => setRespuestas((r) => ({ ...r, [p.id]: v }))} />)}
          <button type="submit" className="boton ancho">Seguir</button>
        </form>
      ) : (
        <form key="datos" className="form" onSubmit={(e) => { e.preventDefault(); porFormulario(e.currentTarget); }}>
          <h2 id="cuestionario-titulo" className="ancho" tabIndex="-1">¿Quién consulta?</h2>
          <label>Nombre<input required autoComplete="name" {...campo('nombre')} /></label>
          <label>Barrio o localidad<input required autoComplete="address-level2" {...campo('ubicacion')} /></label>
          <label>Email<input type="email" autoComplete="email" {...campo('email')} /></label>
          <label>Teléfono (opcional)<input type="tel" autoComplete="tel" {...campo('telefono')} /></label>
          <label className="ancho">Algo más que debamos saber (opcional)<textarea rows="2" {...campo('comentario')} /></label>
          <p className="ayuda ancho">El email solo hace falta si lo enviás por formulario.</p>
          {estado === 'error' && <p className="form-error ancho" role="alert">No se pudo enviar. Probá de nuevo o continuá por WhatsApp.</p>}
          <button type="button" className="boton boton-whatsapp ancho" onClick={(e) => porWhatsapp(e.currentTarget.form)}><MessageCircle aria-hidden="true" /> Continuar por WhatsApp</button>
          <button type="submit" className="boton boton-linea ancho" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar por formulario'}</button>
          <button type="button" className="volver ancho" onClick={() => { setEstado('inicial'); setPaso(1); }}>Volver a las preguntas</button>
        </form>
      )}
    </dialog>
  );
}
