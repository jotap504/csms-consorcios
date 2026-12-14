import { useState } from 'react';
import { AUTOS, CARGADORES, potenciaEfectiva, horasDeCarga, formatoDuracion } from './calc.js';

const HORA_ENCHUFE = 22;
const num = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });

const horaListo = (horas) => {
  const total = Math.round((HORA_ENCHUFE + horas) * 60) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

function motivo(auto, cargador, potencia) {
  if (cargador.trifasico && !auto.tri) {
    return `Este cargador es trifásico y tu auto no carga en trifásica: usa una sola fase y recibe ${num(potencia)} kW. Para aprovecharlo hacen falta un auto y un edificio con trifásica.`;
  }
  if (cargador.trifasico) {
    return potencia < cargador.kw
      ? `Necesita trifásica en el edificio. Tu auto acepta hasta ${num(potencia)} kW, así que no carga más rápido que con uno de 11 kW.`
      : `Necesita suministro trifásico en el edificio. Tu auto aprovecha los ${num(potencia)} kW.`;
  }
  return potencia < cargador.kw
    ? `Tu auto acepta hasta ${num(potencia)} kW: un cargador más grande no lo hace ir más rápido.`
    : `Tu auto aprovecha los ${num(potencia)} kW de este cargador.`;
}

export default function Calculadora() {
  const [tipo, setTipo] = useState('ev');
  const [bateria, setBateria] = useState(AUTOS.ev.bateria);
  const [desde, setDesde] = useState(20);
  const [hasta, setHasta] = useState(100);
  const [cargador, setCargador] = useState('w7');
  const auto = AUTOS[tipo];

  const filas = CARGADORES.map((c) => {
    const potencia = potenciaEfectiva(auto, c);
    return { ...c, potencia, horas: horasDeCarga({ bateria, desde, hasta, potencia }) };
  });
  const actual = filas.find((f) => f.id === cargador);
  const maxHoras = Math.max(...filas.map((f) => f.horas), 0.01);

  return (
    <div className="calc">
      <div className="calc-datos">
        <h3>Tu auto</h3>
        <div className="autos" role="group" aria-label="Tipo de auto">
          {Object.entries(AUTOS).map(([k, a]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => { setTipo(k); setBateria(a.bateria); }}>
              <b>{a.nombre}</b><small>{a.detalle}</small>
            </button>
          ))}
        </div>
        <label className="campo">
          <span>Batería de <b>{bateria} kWh</b></span>
          <input type="range" min={auto.min} max={auto.max} value={bateria} onChange={(e) => setBateria(Number(e.target.value))} />
        </label>

        <h3>Carga actual <small>arrastrá la batería</small></h3>
        <div className="pila">
          <span className="pila-objetivo" style={{ transform: `scaleX(${hasta / 100})` }} />
          <span className="pila-actual" style={{ transform: `scaleX(${desde / 100})` }} />
          <b className="pila-texto">{desde} %</b>
          <input type="range" min="0" max="100" step="5" value={desde} aria-label="Batería actual en porcentaje" onChange={(e) => setDesde(Math.min(Number(e.target.value), hasta - 5))} />
        </div>
        <div className="hasta">
          <span>Cargar hasta</span>
          <div className="segmentado" role="group" aria-label="Cargar hasta">
            {[80, 100].map((v) => (
              <button key={v} type="button" aria-pressed={hasta === v} onClick={() => { setHasta(v); if (desde >= v) setDesde(v - 5); }}>{v} %</button>
            ))}
          </div>
        </div>
      </div>

      <div className="calc-resultado">
        <p className="calc-tiempo" aria-live="polite">
          <span>Tarda</span>
          <strong key={formatoDuracion(actual.horas)}>{formatoDuracion(actual.horas)}</strong>
          <span>{actual.horas < 24 ? `Si lo enchufás a las ${HORA_ENCHUFE}:00, está listo a las ${horaListo(actual.horas)}.` : 'Más de un día: conviene un cargador más potente.'}</span>
        </p>

        <fieldset className="grafico">
          <legend>Tocá un cargador para comparar</legend>
          {filas.map((f) => (
            <label key={f.id} className={cargador === f.id ? 'activo' : ''}>
              <input type="radio" name="cargador" value={f.id} checked={cargador === f.id} onChange={() => setCargador(f.id)} />
              <span className="gr-nombre">{f.nombre}{f.trifasico && <em>requiere trifásica</em>}</span>
              <span className="gr-tiempo">{formatoDuracion(f.horas)}</span>
              <span className="gr-barra" aria-hidden="true"><i style={{ transform: `scaleX(${f.horas / maxHoras})` }} /></span>
            </label>
          ))}
        </fieldset>

        <p className="motivo" key={`${tipo}-${cargador}`}>{motivo(auto, actual, actual.potencia)}</p>
        <p className="nota">Estimación con 10 % de pérdidas. Lo que acepta cada auto figura en su ficha técnica como “carga AC”; algunos trifásicos toman menos en monofásica.</p>
      </div>
    </div>
  );
}
