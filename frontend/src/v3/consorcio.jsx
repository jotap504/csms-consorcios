// Hoja de una pagina para llevar a la asamblea. Se imprime o guarda como PDF desde el navegador.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MessageCircle, Printer } from 'lucide-react';
import { EMAIL, PASOS } from '../v2/datos.js';
import { compartirHoja } from './compartir.js';
import '../v2/v2.css';
import './v3.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <div className="hoja-barra">
      <button type="button" className="boton" onClick={() => window.print()}><Printer aria-hidden="true" /> Descargar PDF o imprimir</button>
      <a className="boton boton-whatsapp" href={compartirHoja()} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Mandar por WhatsApp</a>
      <a className="boton boton-linea" href="/v3/">Volver</a>
    </div>
    <main className="hoja">
      <header>
        <img src="/logo.png" alt="BILON Smart Buildings" />
        <p>Propuesta para tratar en asamblea</p>
      </header>

      <h1>Cargadores para autos eléctricos en nuestro edificio</h1>
      <p>Cómo prepararnos una sola vez, buscando el costo más eficiente y cumpliendo las normas.</p>

      <h2>Qué se hace</h2>
      <ol>
        {PASOS.map(([t, d]) => <li key={t}><b>{t}.</b> {d}</li>)}
      </ol>

      <h2>Por qué no se cae la luz</h2>
      <p>El sistema mide lo que el edificio está usando (ascensor, bombas, luces) y reparte entre los autos solo la potencia que sobra. Si el consumo sube, los autos cargan más despacio; si baja, cargan más rápido.</p>

      <h2>Cómo se cuida el costo</h2>
      <ul>
        <li>Primero se mide, para no pagar una obra que no hace falta.</li>
        <li>La instalación común se hace una vez, pensada para las cocheras que se sumen después.</li>
        <li>Aprovechar la potencia disponible puede evitar o postergar una ampliación.</li>
      </ul>

      <h2>Qué tiene que decidir la asamblea</h2>
      <ol>
        <li>Autorizar el estudio de potencia del edificio.</li>
        <li>Con el informe en la mano, aprobar la instalación común y cómo se reparte su costo.</li>
        <li>Fijar cómo suma su cargador cada propietario o inquilino interesado.</li>
      </ol>

      <h2>Normas</h2>
      <p>AEA 90364-7-722 e IEC 60364-7-722 (instalación), IEC 61851 (carga), conector Tipo 2 IEC 62196 y protocolo abierto OCPP.</p>

      <p className="nota">En CABA hay un proyecto de ley sobre cocheras preparadas para cargar, con media sanción. Al 14/12/2026 no está vigente.</p>

      <footer>BILON Smart Buildings. WhatsApp +54 9 11 6725-8498. {EMAIL}. Av. San Martín 5060, CABA.</footer>
    </main>
  </StrictMode>,
);
