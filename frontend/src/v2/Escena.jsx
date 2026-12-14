import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { simularDia, LIMITE_EDIFICIO } from './calc.js';

const DIA = simularDia();
const INICIO = 16; // 21:00
const ventanas = Array.from({ length: 30 }, (_, i) => ({ x: 92 + (i % 6) * 58, y: 92 + Math.floor(i / 6) * 34, umbral: (i * 17) % 30 }));
const x = (i) => (i / (DIA.length - 1)) * 480;
const y = (kw) => 90 - (kw / 46) * 90;
const area = (arriba, abajo) => `M${DIA.map((f, i) => `${x(i)},${y(arriba(f))}`).join('L')}L${DIA.map((f, i) => `${x(i)},${y(abajo(f))}`).reverse().join('L')}Z`;
const AREA_EDIFICIO = area((f) => f.edificio, () => 0);
const AREA_AUTOS = area((f) => f.edificio + f.carga, (f) => f.edificio);
const reloj = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export default function Escena() {
  const [i, setI] = useState(INICIO);
  const [andando, setAndando] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (!andando) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % DIA.length), 220);
    return () => clearInterval(t);
  }, [andando]);

  const f = DIA[i];
  const hora = f.hora % 24;
  const deDia = hora >= 7 && hora < 19;
  const cargando = f.autos.filter((a) => a.kw > 0).length;
  const arco = ((hora + 17) % 12) / 12; // recorrido del sol o la luna

  return (
    <div className={`escena${deDia ? ' dia' : ''}`}>
      <div className="escena-cabecera">
        <b>{reloj(f.hora)}</b>
        <span>
          El edificio usa {Math.round(f.edificio)} kW.{' '}
          {cargando ? `${cargando} ${cargando === 1 ? 'auto carga' : 'autos cargan'} con ${Math.round(f.carga)} kW.` : 'No hay autos cargando.'}
        </span>
        <button type="button" onClick={() => setAndando((a) => !a)} aria-label={andando ? 'Pausar animación' : 'Reproducir animación'}>
          {andando ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
      </div>

      <svg className="edificio" viewBox="0 0 520 440" role="img" aria-label="Edificio con cocheras en el subsuelo donde la potencia libre se reparte entre los autos conectados">
        <circle className="astro" cx={30 + arco * 460} cy={62 - Math.sin(arco * Math.PI) * 40} r="14" />
        <path className="torre" d="M70 270V70h380v200z" />
        <path className="techo" d="M60 70h400M130 70V48h70v22M340 70V56h44v14" />
        {ventanas.map((v) => (
          <rect key={`${v.x}-${v.y}`} className={`ventana${v.umbral < ((f.edificio - 7) / 29) * 30 ? ' prendida' : ''}`} x={v.x} y={v.y} width="42" height="20" />
        ))}
        <path className="suelo" d="M0 270h520" />

        <rect className="tablero" x="16" y="296" width="44" height="54" rx="4" />
        <path className="rayo" d="M42 306l-12 19h9l-3 16 13-21h-9z" />

        {f.autos.map((a, n) => {
          const cx = 90 + n * 106;
          const recorrido = `M60 ${303 + n * 9}H${cx + 40}V366`;
          return (
            <g key={cx}>
              <path className="cable-base" d={recorrido} />
              <path className={`cable-flujo${a.kw ? ' activo' : ''}`} d={recorrido} style={{ strokeWidth: 2 + a.kw / 3 }} />
              <g transform={`translate(${cx} 362)`}>
                <g className={`auto${a.presente ? '' : ' ausente'}`}>
                  <path className="carroceria" d="M2 34c0-10 5-13 14-14l12-15c2-3 5-4 9-4h22c5 0 8 2 11 6l9 13c9 2 13 5 13 14v6H2z" />
                  <path className="vidrio" d="M33 8h13v12H23zM51 8h9c3 0 5 1 7 4l6 8H51z" />
                  <circle className="rueda" cx="21" cy="40" r="9" />
                  <circle className="rueda" cx="73" cy="40" r="9" />
                </g>
              </g>
              <rect className="bat-fondo" x={cx + 8} y="418" width="78" height="7" />
              <rect className="bat-nivel" x={cx + 8} y="418" width="78" height="7" style={{ transform: `scaleX(${a.presente ? a.nivel / 100 : 0})` }} />
              <text className="kw" x={cx + 47} y="439">{!a.presente ? 'libre' : a.kw ? `${a.kw.toLocaleString('es-AR', { maximumFractionDigits: 1 })} kW` : a.nivel >= 100 ? 'completo' : 'espera'}</text>
            </g>
          );
        })}
      </svg>

      <svg className="dia-grafico" viewBox="0 0 480 90" preserveAspectRatio="none" aria-hidden="true">
        <path className="area-edificio" d={AREA_EDIFICIO} />
        <path className="area-autos" d={AREA_AUTOS} />
        <line className="tope" x1="0" x2="480" y1={y(LIMITE_EDIFICIO)} y2={y(LIMITE_EDIFICIO)} />
        <line className="cursor" x1="0" x2="0" y1="0" y2="90" style={{ transform: `translateX(${x(i)}px)` }} />
      </svg>
      <p className="leyenda">
        <span className="l-edificio">Consumo del edificio</span>
        <span className="l-autos">Autos</span>
        <span className="l-tope">Límite {LIMITE_EDIFICIO} kW</span>
        <span>Ejemplo de una noche</span>
      </p>
    </div>
  );
}
