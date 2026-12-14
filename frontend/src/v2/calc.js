// Estimaciones de carga en corriente alterna (la de cualquier wallbox).
export const RENDIMIENTO = 0.9;
export const MINIMO_KW_POR_AUTO = 1.4; // 6 A monofasico, minimo para que un auto cargue

// mono/tri: kW maximos que se suponen para cada tipo de auto segun el suministro del cargador.
export const AUTOS = {
  phev: { nombre: 'Híbrido enchufable', min: 8, max: 32, bateria: 18, mono: 3.7, tri: 3.7 },
  ev: { nombre: '100 % eléctrico', min: 25, max: 105, bateria: 43, mono: 7.4, tri: 11 },
};

export const CARGADORES = [
  { id: 'portatil', nombre: 'Portátil (enchufe común)', kw: 2.2, trifasico: false },
  { id: 'w3', nombre: 'Wallbox 3,7 kW', kw: 3.7, trifasico: false },
  { id: 'w7', nombre: 'Wallbox 7,4 kW', kw: 7.4, trifasico: false },
  { id: 'w11', nombre: 'Wallbox 11 kW', kw: 11, trifasico: true },
];

export function potenciaEfectiva(auto, cargador) {
  return Math.min(cargador.kw, cargador.trifasico ? auto.tri : auto.mono);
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

// Escena animada: una noche (18:00 a 07:00) comprimida en 40 segundos de video.
export const LIMITE_EDIFICIO = 40;
export const FPS = 30;
export const DURACION = 40;
const HORAS_SIMULADAS = 13;
const KW_ASCENSOR = 7;
const KW_BOMBA = 10;
// [segundo, piso de destino]. Piso 0 es la cochera.
const VIAJES = [[1, 4], [6, 0], [9, 6], [13, 2], [18, 5], [23, 1], [25.5, 0], [29, 3], [34, 6], [37, 1]];
const DURACION_VIAJE = 2.2;
const BOMBEOS = [[4, 10], [16, 21], [27, 32]];
const BASE = [[0, 15], [8, 17], [16, 12], [24, 8], [32, 9], [40, 15]];
const COCHERAS = [
  { llega: 0, bateria: 60, inicial: 20 },
  { llega: 2, bateria: 50, inicial: 35 },
  { llega: 4.5, bateria: 65, inicial: 15 },
  { llega: 7, bateria: 60, inicial: 40 },
];

const interpolar = (puntos, s) => {
  const i = puntos.findIndex(([x]) => x > s);
  const [x0, y0] = puntos[i - 1];
  const [x1, y1] = puntos[i];
  return y0 + ((y1 - y0) * (s - x0)) / (x1 - x0);
};

export function simularNoche() {
  const niveles = COCHERAS.map((c) => c.inicial);
  let tanque = 0.45;
  let piso = 1;
  return Array.from({ length: DURACION * FPS }, (_, i) => {
    const s = i / FPS;
    const viaje = VIAJES.findIndex(([inicio]) => s >= inicio && s < inicio + DURACION_VIAJE);
    if (viaje >= 0) {
      const [inicio, destino] = VIAJES[viaje];
      const origen = viaje === 0 ? 1 : VIAJES[viaje - 1][1];
      const p = (s - inicio) / DURACION_VIAJE;
      piso = origen + (destino - origen) * p * p * (3 - 2 * p);
    }
    const bombeando = BOMBEOS.some(([a, b]) => s >= a && s < b);
    tanque = Math.min(1, Math.max(0.05, tanque + (bombeando ? 0.09 : -0.06) / FPS));

    const base = interpolar(BASE, s);
    const ascensor = viaje >= 0 ? KW_ASCENSOR : 0;
    const bomba = bombeando ? KW_BOMBA : 0;
    const presentes = COCHERAS.map((c) => s >= c.llega);
    const esperando = presentes.map((p, n) => (p && niveles[n] < 100 ? n : -1)).filter((n) => n >= 0);
    const r = repartir({ autos: esperando.length, disponible: LIMITE_EDIFICIO - base - ascensor - bomba, balanceo: true });
    const autos = COCHERAS.map((c, n) => {
      const orden = esperando.indexOf(n);
      const kw = orden >= 0 && orden < r.cargando ? r.porAuto : 0;
      const frame = { presente: presentes[n], nivel: niveles[n], kw };
      niveles[n] = Math.min(100, niveles[n] + ((kw * (HORAS_SIMULADAS / (DURACION * FPS)) * RENDIMIENTO) / c.bateria) * 100);
      return frame;
    });
    return {
      hora: 18 + (s / DURACION) * HORAS_SIMULADAS,
      piso,
      tanque,
      base,
      ascensor,
      bomba,
      carga: autos.reduce((t, a) => t + a.kw, 0),
      autos,
    };
  });
}
