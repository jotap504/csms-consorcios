import { useState } from 'react';
import { repartir, RENDIMIENTO } from './calc.js';

const kw = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
const HORAS_NOCHE = 10;

export default function Simulador() {
  const [autos, setAutos] = useState(5);
  const [disponible, setDisponible] = useState(22);
  const [balanceo, setBalanceo] = useState(true);
  const r = repartir({ autos, disponible, balanceo });
  const escala = Math.max(disponible, r.demanda);
  const nivel = r.porAuto / 7.4;

  return (
    <div className={`sim${r.excedido ? ' sim-excedido' : ''}`}>
      <div className="sim-controles">
        <label className="campo">
          <span>Autos cargando a la vez: <b>{autos}</b></span>
          <input type="range" min="1" max="12" value={autos} onChange={(e) => setAutos(Number(e.target.value))} />
        </label>
        <label className="campo">
          <span>Potencia libre del edificio: <b>{disponible} kW</b></span>
          <input type="range" min="11" max="66" step="1" value={disponible} onChange={(e) => setDisponible(Number(e.target.value))} />
        </label>
        <div className="segmentado" role="group" aria-label="Modo de carga">
          <button type="button" aria-pressed={!balanceo} onClick={() => setBalanceo(false)}>Sin balanceo</button>
          <button type="button" aria-pressed={balanceo} onClick={() => setBalanceo(true)}>Con balanceo</button>
        </div>
      </div>

      <div className="medidor" aria-hidden="true">
        <div className="medidor-carga" style={{ transform: `scaleX(${r.demanda / escala})` }} />
        <div className="medidor-limite" style={{ left: `${(disponible / escala) * 100}%` }} />
      </div>
      <div className="medidor-texto">
        <span>Demanda: <b>{kw(r.demanda)} kW</b></span>
        <span>Límite: <b>{disponible} kW</b></span>
      </div>

      <ul className="cocheras" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => {
          const ocupada = i < autos;
          const cargando = ocupada && i < r.cargando && !r.excedido;
          return (
            <li key={i} className={ocupada ? 'ocupada' : ''}>
              <span className="cochera-nivel" style={{ transform: `scaleY(${cargando ? nivel : 0})` }} />
              <span className="cochera-kw">{!ocupada ? '' : r.excedido ? 'corte' : cargando ? kw(r.porAuto) : 'turno'}</span>
            </li>
          );
        })}
      </ul>

      <p className="sim-resultado" aria-live="polite">
        {r.excedido
          ? `Se piden ${kw(r.demanda)} kW y el edificio tiene ${disponible}. Saltan las protecciones y no carga nadie.`
          : balanceo
            ? `Cargan ${r.cargando} de ${autos} autos a ${kw(r.porAuto)} kW sin pasar el límite. En ${HORAS_NOCHE} horas de noche, cada uno suma unos ${Math.round(r.porAuto * HORAS_NOCHE * RENDIMIENTO)} kWh.`
            : `Todavía entra: ${kw(r.demanda)} de ${disponible} kW. Sumá autos para ver qué pasa.`}
      </p>
      <p className="nota">Ejemplo ilustrativo con wallbox de 7,4 kW. La potencia libre real de cada edificio sale del estudio de potencia.</p>
    </div>
  );
}
