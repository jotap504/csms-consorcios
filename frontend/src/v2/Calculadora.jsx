import { useState } from 'react';
import { CARGADORES, horasDeCarga, formatoDuracion } from './calc.js';

const TIPOS = {
  phev: { nombre: 'Híbrido enchufable', min: 5, max: 30, bateria: 14, maxAuto: 3.7, atajos: [8, 14, 18, 25] },
  bev: { nombre: '100 % eléctrico', min: 20, max: 110, bateria: 50, maxAuto: 11, atajos: [30, 50, 65, 80] },
};

export default function Calculadora() {
  const [tipo, setTipo] = useState('bev');
  const [bateria, setBateria] = useState(TIPOS.bev.bateria);
  const [maxAuto, setMaxAuto] = useState(TIPOS.bev.maxAuto);
  const [cargador, setCargador] = useState('w7');
  const [desde, setDesde] = useState(20);
  const [hasta, setHasta] = useState(100);

  const elegirTipo = (t) => {
    setTipo(t);
    setBateria(TIPOS[t].bateria);
    setMaxAuto(TIPOS[t].maxAuto);
  };

  const filas = CARGADORES.map((c) => ({
    ...c,
    ...horasDeCarga({ bateria, desde, hasta, kwCargador: c.kw, kwMaxAuto: maxAuto }),
  }));
  const actual = filas.find((f) => f.id === cargador);
  const maxHoras = Math.max(...filas.map((f) => f.horas), 0.01);

  return (
    <div className="calc">
      <form className="calc-datos" onSubmit={(e) => e.preventDefault()}>
        <div className="segmentado" role="group" aria-label="Tipo de auto">
          {Object.entries(TIPOS).map(([k, t]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => elegirTipo(k)}>{t.nombre}</button>
          ))}
        </div>

        <label className="campo">
          <span>Capacidad de la batería: <b>{bateria} kWh</b></span>
          <input type="range" min={TIPOS[tipo].min} max={TIPOS[tipo].max} value={bateria} onChange={(e) => setBateria(Number(e.target.value))} />
        </label>
        <div className="atajos">
          {TIPOS[tipo].atajos.map((a) => (
            <button key={a} type="button" aria-pressed={bateria === a} onClick={() => setBateria(a)}>{a} kWh</button>
          ))}
        </div>

        <label className="campo">
          <span>Batería que tenés ahora: <b>{desde} %</b></span>
          <input type="range" min="0" max="95" step="5" value={desde} onChange={(e) => { const v = Number(e.target.value); setDesde(v); if (v >= hasta) setHasta(Math.min(v + 5, 100)); }} />
        </label>
        <label className="campo">
          <span>Hasta cuánto querés cargar: <b>{hasta} %</b></span>
          <input type="range" min="5" max="100" step="5" value={hasta} onChange={(e) => { const v = Number(e.target.value); setHasta(v); if (v <= desde) setDesde(Math.max(v - 5, 0)); }} />
        </label>

        <label className="campo">
          <span>Máximo que acepta tu auto en alterna</span>
          <select value={maxAuto} onChange={(e) => setMaxAuto(Number(e.target.value))}>
            {[3.7, 7.4, 11, 22].map((v) => <option key={v} value={v}>{v.toLocaleString('es-AR')} kW</option>)}
          </select>
          <small>Figura en la ficha técnica como “carga AC”. Si no lo sabés, dejá el valor sugerido.</small>
        </label>
      </form>

      <div className="calc-resultado">
        <p className="calc-tiempo" aria-live="polite">
          <strong>{formatoDuracion(actual.horas)}</strong>
          <span>de {desde} % a {hasta} % con {actual.frase}</span>
        </p>
        <fieldset className="calc-cargadores">
          <legend>Elegí el cargador y compará</legend>
          {filas.map((f) => (
            <label key={f.id} className={cargador === f.id ? 'activo' : ''}>
              <input type="radio" name="cargador" value={f.id} checked={cargador === f.id} onChange={() => setCargador(f.id)} />
              <span className="cg-nombre">{f.nombre}<small>{f.detalle}{f.kw > maxAuto ? `, tu auto toma ${maxAuto.toLocaleString('es-AR')} kW` : ''}</small></span>
              <span className="cg-tiempo">{formatoDuracion(f.horas)}</span>
              <span className="cg-barra" aria-hidden="true"><i style={{ transform: `scaleX(${f.horas / maxHoras})` }} /></span>
            </label>
          ))}
        </fieldset>
        <p className="nota">Estimación con 10 % de pérdidas. El tiempo real cambia según el auto, la temperatura y el estado de la batería.</p>
      </div>
    </div>
  );
}
