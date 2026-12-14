// Estimaciones de carga en corriente alterna (la de cualquier wallbox).
export const RENDIMIENTO = 0.9;
export const MINIMO_KW_POR_AUTO = 1.4; // 6 A monofasico, minimo para que un auto cargue

export const CARGADORES = [
  { id: 'portatil', nombre: 'Portátil en enchufe de casa', frase: 'el cargador portátil', detalle: '220 V, 2,2 kW', kw: 2.2 },
  { id: 'w3', nombre: 'Wallbox 3,7 kW', frase: 'un wallbox de 3,7 kW', detalle: 'monofásico', kw: 3.7 },
  { id: 'w7', nombre: 'Wallbox 7,4 kW', frase: 'un wallbox de 7,4 kW', detalle: 'monofásico', kw: 7.4 },
  { id: 'w11', nombre: 'Wallbox 11 kW', frase: 'un wallbox de 11 kW', detalle: 'trifásico', kw: 11 },
  { id: 'w22', nombre: 'Wallbox 22 kW', frase: 'un wallbox de 22 kW', detalle: 'trifásico', kw: 22 },
];

export function horasDeCarga({ bateria, desde, hasta, kwCargador, kwMaxAuto }) {
  const energia = (bateria * Math.max(hasta - desde, 0)) / 100;
  const potencia = Math.min(kwCargador, kwMaxAuto);
  return { horas: energia / (potencia * RENDIMIENTO), energia, potencia };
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
