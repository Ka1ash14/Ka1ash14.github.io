(() => {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const hero = document.querySelector('.hero');
    if (!location.hash && hero.getBoundingClientRect().bottom > 0) {
      gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity,clipPath' } })
        .from('.hero-line > span', { yPercent: 110, duration: 0.8, stagger: 0.09 }, 0)
        .from('.hero-photo', { clipPath: 'inset(0 100% 0 0 round 8px)', duration: 0.95 }, 0.06)
        .from('.hero-photo img', { scale: 1.14, duration: 1.1 }, 0.05)
        .from('.hero-label, .hero-description, .hero-actions, .hero-figure figcaption', {
          y: 12, opacity: 0, duration: 0.53, stagger: 0.08
        }, 0.28);
    }

    gsap.to('.page-progress', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.2 }
    });

    document.querySelectorAll('[data-reveal]').forEach((element) => {
      ScrollTrigger.create({
        trigger: element,
        start: 'top 89%',
        once: true,
        onEnter: ({ progress }) => {
          if (progress === 1 || element.contains(document.activeElement)) return;
          const visual = element.querySelector('.work-visual');
          const animation = gsap.timeline();
          animation.from(element, {
            y: 22, opacity: 0.5, duration: 0.64, ease: 'power2.out', clearProps: 'transform,opacity'
          });
          if (visual) {
            animation.from(visual, {
              clipPath: 'inset(0 0 15% 0)',
              duration: 0.86,
              ease: 'power3.out',
              clearProps: 'clipPath'
            }, 0);
          }
        }
      });
    });
  });

  media.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
    const collection = document.querySelector('.engine');
    const frames = [...collection.querySelectorAll('.engine-frame')];
    const chapters = [...collection.querySelectorAll('.engine-step')];
    const context = gsap.context(() => {});
    let current = 0;
    collection.classList.add('engine-motion');

    const show = (index) => {
      if (current === index || index < 0 || index >= frames.length) return;
      const previous = frames[current];
      const next = frames[index];
      current = index;
      context.add(() => {
        gsap.to(previous, { opacity: 0, duration: 0.45, ease: 'power2.inOut', overwrite: true });
        gsap.fromTo(next, { scale: 1.035 }, {
          opacity: 1, scale: 1, duration: 0.63, ease: 'power2.out', overwrite: true
        });
      });
    };
    chapters.forEach((chapter, index) => {
      ScrollTrigger.create({
        trigger: chapter,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => show(index),
        onEnterBack: () => show(index)
      });
    });

    return () => {
      context.revert();
      collection.classList.remove('engine-motion');
    };
  });

  const nav = [...document.querySelectorAll('.site-nav a, .header-contact')];
  const sections = nav.map((link) => document.querySelector(link.hash));
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: updateNavigation,
    onRefresh: updateNavigation
  });
  function updateNavigation() {
    const active = sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight * 0.34);
    nav.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
})();
