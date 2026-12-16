import { useState } from 'react';
import { Check } from 'lucide-react';
import { SERVICIOS } from './datos.js';

export default function Formulario({ servicio, setServicio, origen = 'v2' }) {
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '', edificio: '', ubicacion: '', mensaje: '' });
  const [estado, setEstado] = useState('inicial');
  const campo = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });

  const enviar = async (e) => {
    e.preventDefault();
    setEstado('enviando');
    const s = SERVICIOS.find((x) => x.id === servicio);
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: form.nombre,
          email: form.email,
          edificio: form.edificio,
          ubicacion: form.ubicacion,
          mensaje: `[Web ${origen}] Servicio: ${s.nombre}. Teléfono: ${form.telefono || '-'}. ${form.mensaje}`,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      window.gtag?.('event', 'generate_lead', { servicio });
      setEstado('enviado');
    } catch {
      setEstado('error');
    }
  };

  if (estado === 'enviado') {
    return (
      <div className="form form-ok" role="status">
        <Check aria-hidden="true" />
        <h3>Recibimos tu consulta</h3>
        <p>Te respondemos a {form.email}.</p>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={enviar}>
      <label className="ancho">Qué necesitás
        <select value={servicio} onChange={(e) => setServicio(e.target.value)}>
          {SERVICIOS.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
      </label>
      <label>Nombre<input required autoComplete="name" {...campo('nombre')} /></label>
      <label>Email<input required type="email" autoComplete="email" {...campo('email')} /></label>
      <label>Teléfono<input type="tel" autoComplete="tel" {...campo('telefono')} /></label>
      <label>Edificio o empresa<input {...campo('edificio')} /></label>
      <label className="ancho">Barrio o localidad<input {...campo('ubicacion')} /></label>
      <label className="ancho">Contanos tu caso (opcional)<textarea rows="3" {...campo('mensaje')} /></label>
      {estado === 'error' && <p className="form-error ancho" role="alert">No se pudo enviar. Probá de nuevo o escribinos por WhatsApp.</p>}
      <button className="boton ancho" type="submit" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar consulta'}</button>
    </form>
  );
}
