import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { simularNoche, LIMITE_EDIFICIO, FPS } from './calc.js';

const NOCHE = simularNoche();
const CUADRO_INICIAL = 9 * FPS;
const Escena3D = lazy(() => import('./Escena3D.jsx'));
const num = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });
const reloj = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;

// Si la animación 3D no carga, el resto de la página sigue funcionando.
class Contencion extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  render() {
    return this.state.fallo ? <p className="cargando3d">No se pudo cargar la animación.</p> : this.props.children;
  }
}

const HAY_3D = !!document.createElement('canvas').getContext('webgl2');

const xh = (i) => (i / (NOCHE.length - 1)) * 560;
const yh = (kw) => 64 - (kw / 44) * 64;
const muestras = NOCHE.map((f, i) => ({ i, edificio: f.base + f.ascensor + f.bomba, total: f.base + f.ascensor + f.bomba + f.carga })).filter((m) => m.i % 6 === 0);
const area = (arriba, abajo) => `M${muestras.map((m) => `${xh(m.i)},${yh(arriba(m))}`).join('L')}L${muestras.map((m) => `${xh(m.i)},${yh(abajo(m))}`).reverse().join('L')}Z`;
const AREA_EDIFICIO = area((m) => m.edificio, () => 0);
const AREA_AUTOS = area((m) => m.total, (m) => m.edificio);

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
  const cuadro = useRef(CUADRO_INICIAL);
  const corre = andando && aLaVista;

  useEffect(() => { cuadro.current = i; }, [i]);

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
  const total = f.base + f.ascensor + f.bomba + f.carga;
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

      <div className="edificio" role="img" aria-label="Corte de un edificio en 3D: el ascensor y las bombas de agua consumen potencia y los autos de la cochera se reparten la que queda">
        {HAY_3D ? (
          <Contencion>
            <Suspense fallback={<p className="cargando3d">Cargando la animación…</p>}>
              <Escena3D cuadro={cuadro} noche={NOCHE} f={f} activa={aLaVista} corre={corre} />
            </Suspense>
          </Contencion>
        ) : <p className="cargando3d">Este navegador no puede mostrar la animación 3D.</p>}
      </div>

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
