// Link de WhatsApp para reenviar la hoja del consorcio (sin destinatario: se elige al abrir).
export const compartirHoja = () =>
  `https://wa.me/?text=${encodeURIComponent(`Para tratar en el consorcio: cargadores para autos eléctricos en el edificio. ${window.location.origin}/v3/consorcio/`)}`;
