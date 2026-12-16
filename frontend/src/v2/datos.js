// Datos comerciales compartidos por las landings v2 y v3.
import { Gauge, PlugZap, Split, ClipboardCheck } from 'lucide-react';

export const WHATSAPP = '5491167258498';
export const EMAIL = 'comercial@bilon.com.ar';

export const SERVICIOS = [
  { id: 'balanceo', icono: Split, situacion: 'Somos varios y la potencia no alcanza', nombre: 'Balanceo de carga para edificios, cocheras y empresas', accion: 'Pedir propuesta' },
  { id: 'estudio', icono: Gauge, situacion: 'No sé si mi edificio aguanta', nombre: 'Estudio de potencia', accion: 'Pedir estudio' },
  { id: 'cargador', icono: PlugZap, situacion: 'Quiero un cargador en mi casa o cochera', nombre: 'Cargadores, con o sin balanceo', accion: 'Cotizar cargador' },
  { id: 'testeo', icono: ClipboardCheck, situacion: 'Mi wallbox no funciona o funciona mal', nombre: 'Diagnóstico de fallas en wallbox', accion: 'Pedir diagnóstico' },
];

export const waLink = (servicio) => {
  const s = SERVICIOS.find((x) => x.id === servicio);
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola BILON, quiero consultar por: ${s.nombre}.`)}`;
};

export const PASOS = [
  ['Estudio de potencia', 'Medimos cuánto consume el edificio y cuánto queda libre para cargar autos.'],
  ['Infraestructura troncal', 'Dejamos la instalación lista para sumar cocheras sin volver a romper.'],
  ['Medición por usuario', 'Cada uno paga lo que consume, sin cargarlo a las expensas comunes.'],
  ['Balanceo en tiempo real', 'La potencia libre se reparte sola entre los autos conectados, con respaldo 4G.'],
];
