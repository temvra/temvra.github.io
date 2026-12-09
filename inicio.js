/* Portada de Temvra: la línea del ahora marca la hora de quien visita la web, las pantallas de «Por dentro» se turnan con su barra
   de pestañas y la barra de arriba marca en un recuadro blanco la parte de la página en la que estás */
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2, '0');

  /* La línea del ahora: el punto avanza con el día y la etiqueta lleva la hora de quien visita */
  const ahora = document.getElementById('ahora');
  const tic = () => {
    const d = new Date(), min = d.getHours() * 60 + d.getMinutes();
    if (ahora) ahora.style.setProperty('--f', (min / 1440).toFixed(4));
    document.querySelectorAll('.hora-ahora').forEach(e => { e.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()); });
  };
  tic();
  setInterval(tic, 30000);

  /* Por dentro: pestañas con flechas del teclado; se turnan solas cada 6 s mientras se ven, hasta que se toca una */
  const tabs = [...document.querySelectorAll('.pestanas [role=tab]')];
  const escena = document.getElementById('escena');
  const figs = escena ? [...escena.querySelectorAll('figure')] : [];
  const textos = [...document.querySelectorAll('.textos > div')];
  let i = 0, parado = quieto, visible = false, encima = false;
  const ir = (n, foco) => {
    i = (n + tabs.length) % tabs.length;
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    figs.forEach((f, k) => f.classList.toggle('on', k === i));
    textos.forEach((t, k) => { t.hidden = k !== i; });
    escena.setAttribute('aria-labelledby', tabs[i].id);
    if (foco) tabs[i].focus();
  };
  if (escena && tabs.length === figs.length) {
    tabs.forEach((b, k) => {
      b.addEventListener('click', () => { parado = true; ir(k); });
      b.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); parado = true; ir(i + d, true); }
        else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); parado = true; ir(e.key === 'Home' ? 0 : tabs.length - 1, true); }
      });
    });
    document.querySelectorAll('[data-ir]').forEach(a => a.addEventListener('click', () => { parado = true; ir(+a.dataset.ir); }));
    const caja = escena.closest('.escaparate');
    caja.addEventListener('mouseenter', () => { encima = true; });
    caja.addEventListener('mouseleave', () => { encima = false; });
    caja.addEventListener('focusin', () => { encima = true; });
    caja.addEventListener('focusout', () => { encima = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: .4 }).observe(escena);
    setInterval(() => { if (!parado && visible && !encima && !document.hidden) ir(i + 1); }, 6000);
  }

  /* La barra de arriba: la parte en la que estás, en un recuadro blanco (como la pestaña abierta de la app) */
  const enlaces = [...document.querySelectorAll('.barra nav a[href^="#"]')];
  const partes = enlaces.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && partes.length) {
    const vistas = new Set();
    const io = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? vistas.add(e.target) : vistas.delete(e.target));
      const cur = partes.find(p => vistas.has(p));
      enlaces.forEach(a => { if (cur && a.getAttribute('href') === '#' + cur.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    partes.forEach(p => io.observe(p));
  }
})();
