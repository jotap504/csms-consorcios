import { useEffect } from 'react';

// Anima cada bloque [data-anim] cuando entra en pantalla. Sin JS, todo queda visible.
export default function useAparicion(clave) {
  useEffect(() => {
    const io = new IntersectionObserver((entradas) => {
      entradas.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.classList.remove('oculto');
        io.unobserve(e.target);
      });
    }, { threshold: 0.2 });
    document.querySelectorAll('[data-anim]').forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add('oculto');
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, [clave]);
}
