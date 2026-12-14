import { useState } from 'react';
import { AUTOS, CARGADORES, potenciaEfectiva, horasDeCarga, formatoDuracion } from './calc.js';

const HORA_ENCHUFE = 22;

// Capacidades aproximadas en kWh, solo como referencia: cambian segun version y año.
const MODELOS = {
  phev: [
    ['Mini Countryman SE', 10], ['Jeep Compass 4xe', 11], ['BMW 330e', 12], ['Ford Kuga PHEV', 14],
    ['Toyota RAV4 Prime', 18], ['BYD Song Pro DM-i', 18], ['Volvo XC60 Recharge', 19], ['Mitsubishi Outlander PHEV', 20],
    ['BMW X5 xDrive50e', 26], ['BYD Shark', 30], ['Mercedes-Benz GLC 300e', 31],
  ],
  ev: [
    ['Renault Kwid E-Tech', 27], ['BYD Dolphin Mini GL', 30], ['Fiat 500e', 42], ['BYD Dolphin Mini GS', 43],
    ['BYD Yuan Pro', 45], ['Peugeot e-208', 50], ['Volvo EX30', 51], ['Tesla Model 3', 60],
    ['BYD Yuan Plus', 60], ['BMW iX1', 65], ['Volvo EX30 Extended Range', 69], ['Kia EV6', 77],
    ['Tesla Model Y Long Range', 78], ['Porsche Taycan', 93], ['Audi Q8 e-tron', 106],
  ],
};

const modelosCercanos = (tipo, bateria) =>
  [...MODELOS[tipo]]
    .sort((a, b) => Math.abs(a[1] - bateria) - Math.abs(b[1] - bateria))
    .slice(0, 3)
    .sort((a, b) => a[1] - b[1]);

const horaListo = (horas) => {
  const total = Math.round((HORA_ENCHUFE + horas) * 60) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

function aclaracion(tipo, cargador) {
  if (tipo === 'phev' && cargador.kw > 3.7) {
    return 'Calculamos que un híbrido enchufable toma hasta 3,7 kW: un cargador más grande no lo hace más rápido.';
  }
  if (cargador.trifasico) {
    return 'El de 11 kW es trifásico: el edificio necesita trifásica y el auto tiene que admitirla. Si no la admite, carga más lento que con el de 7,4 kW.';
  }
  return null;
}

export default function Calculadora() {
  const [tipo, setTipo] = useState('ev');
  const [bateria, setBateria] = useState(AUTOS.ev.bateria);
  const [desde, setDesde] = useState(20);
  const [hasta, setHasta] = useState(100);
  const [cargador, setCargador] = useState('w7');
  const auto = AUTOS[tipo];

  const filas = CARGADORES.map((c) => ({
    ...c,
    horas: horasDeCarga({ bateria, desde, hasta, potencia: potenciaEfectiva(auto, c) }),
  }));
  const actual = filas.find((f) => f.id === cargador);
  const maxHoras = Math.max(...filas.map((f) => f.horas), 0.01);
  const texto = aclaracion(tipo, actual);

  return (
    <div className="calc">
      <div className="calc-datos">
        <h3>Tu auto</h3>
        <div className="segmentado" role="group" aria-label="Tipo de auto">
          {Object.entries(AUTOS).map(([k, a]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => { setTipo(k); setBateria(a.bateria); }}>{a.nombre}</button>
          ))}
        </div>

        <label className="campo">
          <span>Batería de <b>{bateria} kWh</b></span>
          <input type="range" min={auto.min} max={auto.max} value={bateria} onChange={(e) => setBateria(Number(e.target.value))} />
        </label>
        <div className="modelos">
          <p>Autos con una batería parecida</p>
          <ul>
            {modelosCercanos(tipo, bateria).map(([nombre, kwh]) => <li key={nombre}>{nombre}<b>{kwh} kWh</b></li>)}
          </ul>
        </div>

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
              <span className="gr-nombre">{f.nombre}{f.trifasico && <em>trifásico</em>}</span>
              <span className="gr-tiempo">{formatoDuracion(f.horas)}</span>
              <span className="gr-barra" aria-hidden="true"><i style={{ transform: `scaleX(${f.horas / maxHoras})` }} /></span>
            </label>
          ))}
        </fieldset>

        {texto && <p className="motivo" key={texto}>{texto}</p>}
        <p className="nota">Estimación con 10 % de pérdidas. Cada auto tiene su propio máximo de carga; figura en la ficha técnica como “carga AC”.</p>
      </div>
    </div>
  );
}
