/* Portada de Temvra: la línea del ahora marca la hora de quien visita la web, las pantallas de «Por dentro» se turnan con su barra
   de pestañas, la barra de arriba marca en un recuadro blanco la parte de la página en la que estás y, en «Siete estilos», al pulsar
   uno toda la portada se ve con ese estilo de la app */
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

  /* Siete estilos: al pulsar uno, toda la portada se ve con ese estilo (colores, letras y formas con estilos.css, y las pantallas de
     la app: la de arriba, las de «Por dentro» y los widgets) y un aviso abajo lo dice y deja volver a Póster. No se guarda: en otra
     página o al volver a entrar, es Póster */
  const lista = document.querySelector('ul.estilos');
  const aviso = document.querySelector('.aviso-estilo');
  const estado = document.getElementById('estado-estilo');
  if (lista && aviso && estado) {
    const raiz = document.documentElement;
    const tarjetas = [...lista.querySelectorAll('li[data-estilo]')];
    const nombre = {};
    const meta = document.querySelector('meta[name="theme-color"]');
    const temaPoster = meta ? meta.content : '#0B0B0D';
    const fotos = [...document.querySelectorAll(':is(.tel, .escena, .widgets) :is(source[srcset], img)')];
    const nombres = [...document.querySelectorAll('[data-nombre-estilo]')];
    const letras = { papel: ['400 1em Literata'], metro: ['800 1em "Adwaita Sans"'], riso: ['400 1em "Duo Temvra"', '700 1em "Duo Temvra"'] };
    // Cada pantalla tiene una imagen por estilo, img/<pantalla>-<estilo>-<claro|oscuro>.webp, y la de Póster va sin el estilo
    const ruta = (url, e) => url.replace(/(movil-[a-z]+|pc-agenda|widgets(?:-movil)?)(?:-[a-z]+)?-(claro|oscuro)\.webp/,
      (_, p, m) => p + (e === 'poster' ? '' : '-' + e) + '-' + m + '.webp');
    const cerca = img => { const r = img.getBoundingClientRect(); return r.width > 0 && r.bottom > -innerHeight && r.top < 2 * innerHeight; };
    const aTiempo = (ps, ms) => Promise.race([Promise.allSettled(ps), new Promise(r => setTimeout(r, ms))]);
    const pintarTema = () => { if (meta) meta.content = getComputedStyle(raiz).getPropertyValue('--tema').trim() || temaPoster; };
    let activo = lista.dataset.activo || 'poster', turno = 0;

    const marcar = () => tarjetas.forEach(li => {
      const si = li.dataset.estilo === activo;
      li.classList.toggle('activo', si);
      li.querySelector('h3 button').setAttribute('aria-pressed', String(si));
    });
    const decir = texto => { estado.textContent = ''; setTimeout(() => { estado.textContent = texto; }, 60); };

    const poner = async (e, ancla) => {
      if (e === activo || !nombre[e]) return;
      const mio = ++turno;
      // Antes de cambiar, que estén ya las letras, la pantalla de arriba y las que se ven cerca, para que no se vea a medias
      const espera = (letras[e] || []).map(f => document.fonts ? document.fonts.load(f) : null);
      fotos.forEach(f => {
        if (f.tagName !== 'IMG' || !f.currentSrc || !(f.closest('.tel') || cerca(f))) return;
        const pre = new Image(); pre.src = ruta(f.currentSrc, e); espera.push(pre.decode());
      });
      await aTiempo(espera, 1200);
      if (mio !== turno) return;
      const antes = ancla ? ancla.getBoundingClientRect().top : 0;
      const cambiar = () => {
        // La tarjeta pulsada se queda donde estaba aunque cambie el alto de lo de arriba
        raiz.style.overflowAnchor = document.body.style.overflowAnchor = 'none';
        if (e === 'poster') raiz.removeAttribute('data-estilo'); else raiz.dataset.estilo = e;
        fotos.forEach(f => {
          if (f.tagName === 'SOURCE') f.srcset = ruta(f.getAttribute('srcset'), e);
          else { f.src = ruta(f.getAttribute('src'), e); f.alt = f.alt.replace(nombre[activo], nombre[e]); }
        });
        nombres.forEach(n => { n.textContent = nombre[e]; });
        activo = lista.dataset.activo = e;
        marcar();
        pintarTema();
        aviso.querySelector('.nombre-estilo').textContent = nombre[e];
        aviso.hidden = e === 'poster';
        if (ancla) {
          const d = ancla.getBoundingClientRect().top - antes;
          if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' });
        }
        requestAnimationFrame(() => { raiz.style.overflowAnchor = document.body.style.overflowAnchor = ''; });
        decir(e === 'poster' ? aviso.dataset.vuelta : [...aviso.querySelector('p').childNodes].map(n => n.textContent.trim()).filter(Boolean).join('. '));
      };
      if (document.startViewTransition && !quieto) document.startViewTransition(cambiar); else cambiar();
    };

    // El nombre de cada tarjeta pasa a ser un botón que ocupa toda la tarjeta; la elegida lleva «Activo»
    tarjetas.forEach(li => {
      const h3 = li.querySelector('h3');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = nombre[li.dataset.estilo] = h3.textContent.trim();
      b.setAttribute('aria-describedby', 'pista-estilos');
      h3.replaceChildren(b);
      const chip = document.createElement('span');
      chip.className = 'chip-activo';
      chip.setAttribute('aria-hidden', 'true');
      chip.textContent = lista.dataset.chip || '';
      li.append(chip);
      b.addEventListener('click', () => poner(li.dataset.estilo, li));
    });
    marcar();
    const pista = document.getElementById('pista-estilos');
    if (pista) pista.hidden = false;
    aviso.querySelector('.volver').addEventListener('click', () => {
      const centro = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      poner('poster', centro && !aviso.contains(centro) && !centro.closest('.barra') ? centro : null);
      const b = lista.querySelector('li[data-estilo="poster"] h3 button');
      if (b) b.focus({ preventScroll: true });
    });
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', pintarTema);
  }
})();
