const orbit = document.querySelector('.service-orbit');

if (orbit) {
  const cards = [...orbit.querySelectorAll('.offer')];
  const buttons = [...orbit.querySelectorAll('.orbit-route button')];
  const viewport = orbit.querySelector('.orbit-viewport');
  const cover = orbit.querySelector('.orbit-cover');
  const counter = orbit.querySelector('.orbit-counter');
  const status = orbit.querySelector('.orbit-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sources = cards.map((card) => card.querySelector('.offer-cover img').src);
  let current = 0;
  let scene;
  let loading = false;
  let nearViewport = false;
  let touchStart;

  function select(index, announce = true) {
    const next = (index + cards.length) % cards.length;
    if (next === current && announce) return;
    current = next;
    cards.forEach((card, i) => { card.hidden = i !== next; });
    buttons.forEach((button, i) => { button.setAttribute('aria-pressed', String(i === next)); });
    counter.textContent = `${String(next + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    cover.src = sources[next];
    const name = cards[next].querySelector('h3').textContent;
    if (announce) {
      status.textContent = `${name}, услуга ${next + 1} из ${cards.length}`;
      if (!reduced.matches && cards[next].animate) {
        cards[next].animate(
          [{ opacity: 0.45, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 440, easing: 'cubic-bezier(.15,.7,.25,1)' }
        );
      }
    }
    scene?.move(next, reduced.matches);
  }

  async function loadScene() {
    if (!nearViewport || reduced.matches || scene || loading) return;
    loading = true;
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return;
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      const { createScene } = await import('./orbit-scene.js');
      if (reduced.matches) return;
      scene = await createScene(orbit.querySelector('.orbit-canvas'), sources, current);
      scene.move(current, true);
      orbit.classList.add('orbit-rendered');
    } catch (error) {
      console.warn('3D services preview is unavailable.', error);
    } finally {
      loading = false;
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index));
    button.addEventListener('keydown', (event) => {
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!direction && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      const next = direction
        ? (index + direction + buttons.length) % buttons.length
        : event.key === 'Home' ? 0 : buttons.length - 1;
      select(next);
      buttons[next].focus();
    });
  });
  orbit.querySelector('.orbit-prev').addEventListener('click', () => select(current - 1));
  orbit.querySelector('.orbit-next').addEventListener('click', () => select(current + 1));
  viewport.addEventListener('touchstart', (event) => {
    if (event.touches.length === 1) {
      const { clientX, clientY } = event.touches[0];
      touchStart = [clientX, clientY];
    } else touchStart = null;
  }, { passive: true });
  viewport.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart[0];
    const dy = event.changedTouches[0].clientY - touchStart[1];
    touchStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) select(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  viewport.addEventListener('touchcancel', () => { touchStart = null; });
  reduced.addEventListener('change', () => {
    if (reduced.matches) scene?.move(current, true);
    else loadScene();
  });

  select(0, false);
  orbit.classList.add('orbit-ready');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      nearViewport = true;
      observer.disconnect();
      loadScene();
    }, { rootMargin: '180px 0px' });
    observer.observe(orbit);
  } else {
    nearViewport = true;
    loadScene();
  }
}
