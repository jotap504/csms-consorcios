// Estimaciones de carga en corriente alterna (la de cualquier wallbox).
export const RENDIMIENTO = 0.9;
export const MINIMO_KW_POR_AUTO = 1.4; // 6 A monofasico, minimo para que un auto cargue

// mono/tri: kW maximos que acepta el auto en cada tipo de suministro (tri 0 = no carga en trifasica).
export const AUTOS = {
  phev: { nombre: 'Híbrido enchufable', detalle: 'hasta 3,7 kW', min: 8, max: 30, bateria: 14, mono: 3.7, tri: 0 },
  ev: { nombre: 'Eléctrico', detalle: 'monofásico, 7,4 kW', min: 25, max: 100, bateria: 50, mono: 7.4, tri: 0 },
  ev3: { nombre: 'Eléctrico trifásico', detalle: '11 kW', min: 25, max: 110, bateria: 65, mono: 7.4, tri: 11 },
};

// fase: kW que entrega una sola fase (lo que aprovecha un auto monofasico).
export const CARGADORES = [
  { id: 'portatil', nombre: 'Portátil (enchufe común)', kw: 2.2, fase: 2.2, trifasico: false },
  { id: 'w3', nombre: 'Wallbox 3,7 kW', kw: 3.7, fase: 3.7, trifasico: false },
  { id: 'w7', nombre: 'Wallbox 7,4 kW', kw: 7.4, fase: 7.4, trifasico: false },
  { id: 'w11', nombre: 'Wallbox 11 kW', kw: 11, fase: 3.7, trifasico: true },
  { id: 'w22', nombre: 'Wallbox 22 kW', kw: 22, fase: 7.4, trifasico: true },
];

export function potenciaEfectiva(auto, cargador) {
  if (cargador.trifasico && auto.tri) return Math.min(cargador.kw, auto.tri);
  return Math.min(cargador.fase, auto.mono);
}

export function horasDeCarga({ bateria, desde, hasta, potencia }) {
  return (bateria * Math.max(hasta - desde, 0)) / 100 / (potencia * RENDIMIENTO);
}

export function formatoDuracion(horas) {
  const min = Math.round(horas * 60);
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function repartir({ autos, disponible, balanceo, kwPorCargador = 7.4 }) {
  if (!balanceo) {
    const demanda = autos * kwPorCargador;
    return { demanda, cargando: autos, porAuto: kwPorCargador, excedido: demanda > disponible };
  }
  const cargando = Math.min(autos, Math.floor(disponible / MINIMO_KW_POR_AUTO));
  const porAuto = Math.min(kwPorCargador, disponible / cargando);
  return { demanda: porAuto * cargando, cargando, porAuto, excedido: false };
}

// Una noche de ejemplo en un edificio, de 17:00 a 09:45, en pasos de 15 minutos.
export const LIMITE_EDIFICIO = 40;
const CONSUMO_POR_HORA = [14, 12, 11, 10, 10, 12, 18, 26, 28, 24, 22, 23, 26, 24, 22, 22, 24, 28, 33, 36, 35, 30, 24, 18];
const COCHERAS = [
  { llega: 18, sale: 31, bateria: 50, inicial: 25 },
  { llega: 19, sale: 32, bateria: 14, inicial: 40 },
  { llega: 20, sale: 31.5, bateria: 65, inicial: 20 },
  { llega: 22, sale: 33, bateria: 50, inicial: 55 },
];

export function simularDia() {
  const niveles = COCHERAS.map((c) => c.inicial);
  return Array.from({ length: 68 }, (_, i) => {
    const hora = 17 + i / 4;
    const desdeHora = Math.floor(hora) % 24;
    const t = hora % 1;
    const edificio = CONSUMO_POR_HORA[desdeHora] * (1 - t) + CONSUMO_POR_HORA[(desdeHora + 1) % 24] * t;
    const presentes = COCHERAS.map((c) => hora >= c.llega && hora < c.sale);
    const esperando = presentes.map((p, n) => (p && niveles[n] < 100 ? n : -1)).filter((n) => n >= 0);
    const r = repartir({ autos: esperando.length, disponible: LIMITE_EDIFICIO - edificio, balanceo: true });
    const autos = COCHERAS.map((c, n) => {
      const orden = esperando.indexOf(n);
      const kw = orden >= 0 && orden < r.cargando ? r.porAuto : 0;
      const frame = { presente: presentes[n], nivel: niveles[n], kw };
      niveles[n] = Math.min(100, niveles[n] + ((kw * 0.25 * RENDIMIENTO) / c.bateria) * 100);
      return frame;
    });
    return { hora, edificio, carga: autos.reduce((s, a) => s + a.kw, 0), autos };
  });
}
