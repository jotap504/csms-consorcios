import { memo, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { simularNoche, LIMITE_EDIFICIO, FPS } from './calc.js';

const NOCHE = simularNoche();
const CUADRO_INICIAL = 9 * FPS;
const PISOS = [578, 428, 375, 322, 269, 216, 163]; // piso de la cabina; 0 es la cochera
const XS = [62, 146, 308, 392];
const PINTURAS = [['#8fd0ff', '#2f7fd6'], ['#ffffff', '#aebccf'], ['#ff9a6b', '#d4502a'], ['#7ef0cf', '#1d9b86']];
const ENCENDIDAS = new Set(['1-0', '2-3', '4-1', '5-2', '0-2', '3-3']);
const ESTRELLAS = Array.from({ length: 36 }, (_, i) => [(i * 97) % 556, (i * 53) % 230, i % 3 === 0 ? 1.6 : 1]);
const num = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
const reloj = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;

const xh = (i) => (i / (NOCHE.length - 1)) * 560;
const yh = (kw) => 64 - (kw / 44) * 64;
const muestras = NOCHE.map((f, i) => ({ i, edificio: f.base + f.ascensor + f.bomba, total: f.base + f.ascensor + f.bomba + f.carga })).filter((m) => m.i % 6 === 0);
const area = (arriba, abajo) => `M${muestras.map((m) => `${xh(m.i)},${yh(arriba(m))}`).join('L')}L${muestras.map((m) => `${xh(m.i)},${yh(abajo(m))}`).reverse().join('L')}Z`;
const AREA_EDIFICIO = area((m) => m.edificio, () => 0);
const AREA_AUTOS = area((m) => m.total, (m) => m.edificio);

// Todo lo que no cambia cuadro a cuadro.
const Fondo = memo(function Fondo() {
  return (
    <g>
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#050f24" /><stop offset="1" stopColor="#1b3f73" />
        </linearGradient>
        <linearGradient id="alba" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.3" stopColor="#5b7fc4" stopOpacity="0" /><stop offset="1" stopColor="#ffb27a" />
        </linearGradient>
        <linearGradient id="fachada" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#27487a" /><stop offset="0.55" stopColor="#1c365f" /><stop offset="1" stopColor="#132848" />
        </linearGradient>
        <linearGradient id="vidrio" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#24457a" /><stop offset="0.5" stopColor="#0d2142" /><stop offset="1" stopColor="#17315a" />
        </linearGradient>
        <linearGradient id="calida" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9ae" /><stop offset="1" stopColor="#f2a94a" />
        </linearGradient>
        <linearGradient id="cochera" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#101f38" /><stop offset="1" stopColor="#1f3457" />
        </linearGradient>
        <linearGradient id="agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6fe3ff" /><stop offset="1" stopColor="#1673c4" />
        </linearGradient>
        {PINTURAS.map(([claro, oscuro], n) => (
          <linearGradient key={claro} id={`pintura${n}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={claro} /><stop offset="1" stopColor={oscuro} />
          </linearGradient>
        ))}
      </defs>

      <rect width="560" height="430" fill="url(#cielo)" />
      {ESTRELLAS.map(([x, y, r], i) => <circle key={`${x}-${y}`} className="estrella" cx={x} cy={y + 6} r={r} style={{ animationDelay: `${(i % 7) * 0.4}s` }} />)}
      <path fill="#12294d" d="M0 430V318h38v-30h34v62h30v80zM448 430V300h26v-42h40v66h24v-22h22v128z" />

      <rect y="430" width="560" height="170" fill="url(#cochera)" />
      <rect y="428" width="560" height="8" fill="#5c7aa8" />
      <path stroke="#2d466f" strokeWidth="2" d="M0 570h560" />
      <path stroke="#c9d6ea" strokeWidth="2" strokeOpacity=".25" d="M58 532v38M142 532v38M228 532v38M304 532v38M388 532v38M474 532v38" />

      <rect x="70" y="110" width="380" height="318" fill="url(#fachada)" />
      <rect x="62" y="104" width="396" height="9" rx="2" fill="#6d8dbd" />
      {[0, 1, 2, 3, 4, 5].map((piso) => (
        <g key={piso}>
          <rect x="70" y={160 + piso * 53} width="380" height="5" fill="#46679a" />
          {[86, 156, 316, 386].map((x, col) => {
            const luz = ENCENDIDAS.has(`${piso}-${col}`);
            return (
              <g key={x}>
                <rect x={x} y={122 + piso * 53} width="48" height="32" rx="2" fill={luz ? 'url(#calida)' : 'url(#vidrio)'} />
                <path stroke="#0b1b35" strokeWidth="2" d={`M${x + 24} ${122 + piso * 53}v32`} />
                <rect x={x - 3} y={154 + piso * 53} width="54" height="3" fill="#6d8dbd" />
              </g>
            );
          })}
        </g>
      ))}

      <rect x="232" y="112" width="66" height="468" fill="#071530" />
      <path stroke="#3d5c8c" strokeWidth="2" d="M236 112v466M294 112v466" />

      <path stroke="#6d8dbd" strokeWidth="4" d="M344 92v14M424 92v14" />
      <rect x="330" y="36" width="108" height="58" rx="6" fill="#0b1f3f" stroke="#8fabd4" strokeWidth="3" />

      <path fill="none" stroke="#36578a" strokeWidth="9" strokeLinejoin="round" d="M502 532H482V66H440" />

      <rect x="10" y="448" width="34" height="66" rx="4" fill="#2b4a78" stroke="#8fabd4" strokeWidth="2" />
      <path fill="#ff7a1a" d="M31 462l-12 21h9l-3 19 13-25h-9z" />
    </g>
  );
});

function Auto({ n, auto }) {
  const x = XS[n];
  return (
    <g transform={`translate(${x} 0)`}>
      <g className={`auto${auto.presente ? '' : ' ausente'}`}>
        <ellipse cx="39" cy="566" rx="40" ry="5" fill="#000" opacity=".4" />
        <path fill={`url(#pintura${n})`} d="M1 553c0-10 2-14 9-16l9-2c6-11 11-16 22-16h9c10 0 16 5 22 15 6 2 6 5 6 12v8c0 3-2 4-5 4H6c-3 0-5-2-5-5z" />
        <path fill="#10264a" d="M24 535c4-8 8-12 16-12h2v12zM46 523h4c7 0 11 4 16 12H46z" />
        <path stroke="#fff" strokeOpacity=".35" fill="none" d="M10 541h60" />
        <rect x="73" y="541" width="5" height="5" rx="1" fill="#fff3b0" />
        <rect x="1" y="541" width="4" height="5" rx="1" fill="#ff5b4d" />
        {[18, 61].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="558" r="9.5" fill="#050d1d" />
            <circle cx={cx} cy="558" r="4.5" fill="#c3d3ea" />
          </g>
        ))}
        <circle cx="12" cy="540" r="3" fill={auto.kw ? '#5fe0a8' : '#5b6b84'} className={auto.kw ? 'puerto' : ''} />
      </g>
      <rect x="6" y="494" width="66" height="9" rx="4.5" fill="#06132a" />
      <rect x="6" y="494" width={auto.presente ? Math.max(9, 66 * (auto.nivel / 100)) : 0} height="9" rx="4.5" fill="#5fe0a8" />
      <text className="rotulo" x="39" y="490">{auto.presente ? `${Math.floor(auto.nivel)} %` : ''}</text>
      <text className="rotulo grande" x="39" y="591">{!auto.presente ? 'libre' : auto.kw ? `${num(auto.kw)} kW` : auto.nivel >= 100 ? 'listo' : 'espera'}</text>
    </g>
  );
}

function mensaje(f) {
  const cargando = f.autos.find((a) => a.kw > 0);
  if (!cargando) return 'Los autos completaron la carga.';
  const kw = `${num(cargando.kw)} kW`;
  if (f.bomba && f.ascensor) return `Bombas y ascensor a la vez: cada auto baja a ${kw}.`;
  if (f.bomba) return `Arrancó la bomba de agua: cada auto baja a ${kw}.`;
  if (f.ascensor) return `Se mueve el ascensor: cada auto carga a ${kw}.`;
  return `Bombas y ascensor quietos: cada auto sube a ${kw}.`;
}

export default function Escena() {
  const [i, setI] = useState(CUADRO_INICIAL);
  const [andando, setAndando] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [aLaVista, setALaVista] = useState(true);
  const caja = useRef(null);
  const corre = andando && aLaVista;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setALaVista(e.isIntersecting));
    io.observe(caja.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!corre) return undefined;
    let anterior = performance.now();
    let id = requestAnimationFrame(function paso(ahora) {
      const cuadros = Math.floor(((ahora - anterior) / 1000) * FPS);
      if (cuadros > 0) {
        anterior += (cuadros * 1000) / FPS;
        setI((n) => (n + cuadros) % NOCHE.length);
      }
      id = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(id);
  }, [corre]);

  const f = NOCHE[i];
  const segundo = i / FPS;
  const avance = i / NOCHE.length;
  const abajo = Math.floor(f.piso);
  const yCabina = PISOS[abajo] + (PISOS[Math.min(abajo + 1, 6)] - PISOS[abajo]) * (f.piso - abajo);
  const total = f.base + f.ascensor + f.bomba + f.carga;
  const nivelAgua = 52 * f.tanque;
  const ola = (segundo * 40) % 36;
  const partes = [
    ['luces', 'Luces y servicios', f.base],
    ['bombas', 'Bombas de agua', f.bomba],
    ['ascensor', 'Ascensor', f.ascensor],
    ['autos', 'Autos', f.carga],
  ];

  return (
    <div className={`escena${corre ? '' : ' quieta'}`} ref={caja}>
      <div className="escena-cabecera">
        <b>{reloj(f.hora)}</b>
        <span>{mensaje(f)}</span>
        <button type="button" onClick={() => setAndando((a) => !a)} aria-label={andando ? 'Pausar animación' : 'Reproducir animación'}>
          {andando ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
      </div>

      <svg className="edificio" viewBox="0 0 560 600" role="img" aria-label="Corte de un edificio: el ascensor y las bombas de agua consumen potencia y los autos de la cochera se reparten la que queda">
        <Fondo />
        <rect width="560" height="430" fill="url(#alba)" opacity={Math.max(0, (avance - 0.75) * 2.4)} style={{ mixBlendMode: 'screen' }} />
        <circle cx={40 + avance * 480} cy={90 - Math.sin(avance * Math.PI) * 66} r="13" fill="#e6eeff" />

        {/* tanque */}
        <svg x="333" y="39" width="102" height="52" viewBox="0 0 102 52">
          <path fill="url(#agua)" transform={`translate(${-ola} ${52 - nivelAgua})`} d="M0 3q9-6 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0V60H0z" />
        </svg>
        <text className="rotulo" x="384" y="26">Tanque {Math.round(f.tanque * 100)} %</text>

        {/* cañeria y bomba */}
        <path className={`flujo agua${f.bomba ? ' activo' : ''}`} d="M502 532H482V66H440" />
        <circle cx="516" cy="532" r="22" fill="#17315a" stroke={f.bomba ? '#6fe3ff' : '#8fabd4'} strokeWidth="3" />
        <g transform={`translate(516 532) rotate(${f.bomba ? (segundo * 620) % 360 : 0})`}>
          <path fill={f.bomba ? '#6fe3ff' : '#8fabd4'} d="M0-3C2-12 9-17 15-12 11-12 6-8 3 0zM2.600 1.500C11.400 4.300 16.200 11.600 8.900 19c1.700-3.600.7-9.600-7.400-16zM-2.600 1.500C-13.4 7.700-25.200-2-23.900-7c1.700 3.600 6.700 8.600 21.400 6.500z" />
          <circle r="4" fill="#fff" />
        </g>
        <rect x="496" y="554" width="40" height="9" rx="2" fill="#46679a" />
        <text className={`rotulo grande${f.bomba ? ' cian' : ''}`} x="507" y="591">Bombas</text>

        {/* ascensor */}
        <path stroke="#8fabd4" strokeWidth="1.5" d={`M265 112V${yCabina - 46}`} />
        <rect x="286" y={112 + (578 - yCabina) * 0.72} width="6" height="34" fill="#6d8dbd" />
        <g transform={`translate(240 ${yCabina - 46})`}>
          <rect width="50" height="46" rx="3" fill="url(#calida)" />
          <g fill="#6a4320">
            <circle cx="18" cy="17" r="4.5" /><path d="M11 40V28q0-5 7-5t7 5v12z" />
            <circle cx="34" cy="21" r="3.8" /><path d="M28 40v-9q0-4 6-4t6 4v9z" />
          </g>
          <rect width="50" height="46" rx="3" fill="none" stroke={f.ascensor ? '#ffb347' : '#8fabd4'} strokeWidth="3" />
          <path stroke="#b9812f" d="M25 2v42" />
        </g>
        <g transform={`translate(265 100) rotate(${(f.piso * 420) % 360})`}>
          <circle r="11" fill="#17315a" stroke={f.ascensor ? '#ffb347' : '#8fabd4'} strokeWidth="3" />
          <path stroke="#c3d3ea" strokeWidth="2" d="M-9 0h18M0-9v18" />
        </g>
        <text className={`rotulo${f.ascensor ? ' ambar' : ''}`} x="265" y="80">Ascensor</text>

        {/* cables y autos */}
        {f.autos.map((a, n) => {
          const d = `M44 ${450 + n * 7}H${XS[n] + 4}V540H${XS[n] + 12}`;
          return (
            <g key={XS[n]}>
              <path className="cable" d={d} />
              <path className={`flujo luz${a.kw ? ' activo' : ''}`} d={d} style={{ strokeWidth: 2 + a.kw / 2.5, animationDuration: `${a.kw ? Math.min(2, 4 / a.kw) : 1}s` }} />
            </g>
          );
        })}
        {f.autos.map((a, n) => <Auto key={XS[n]} n={n} auto={a} />)}
      </svg>

      <div className="reparto" aria-hidden="true">
        {partes.map(([id, , kw]) => <i key={id} className={`p-${id}`} style={{ flexGrow: kw }} />)}
        <i style={{ flexGrow: Math.max(0, LIMITE_EDIFICIO - total) }} />
      </div>
      <ul className="leyenda">
        {partes.map(([id, nombre, kw]) => (
          <li key={id} className={`p-${id}`}>{nombre}<b>{Math.round(kw)} kW</b></li>
        ))}
      </ul>

      <svg className="historia" viewBox="0 0 560 64" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#7b9cd0" d={AREA_EDIFICIO} />
        <path fill="#5fe0a8" d={AREA_AUTOS} />
        <rect x={xh(i)} width={560 - xh(i)} height="64" fill="#0b2242" opacity=".78" />
        <line className="tope" x1="0" x2="560" y1={yh(LIMITE_EDIFICIO)} y2={yh(LIMITE_EDIFICIO)} />
      </svg>
      <p className="escena-pie">Nunca se pasa de los {LIMITE_EDIFICIO} kW. Simulación ilustrativa de una noche.</p>
    </div>
  );
}
