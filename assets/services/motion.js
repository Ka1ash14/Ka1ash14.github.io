(() => {
  const { gsap } = window;
  if (!gsap) return;

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const hero = document.querySelector('.hero');
    if (hero && hero.getBoundingClientRect().top >= -80 && !location.hash) {
      gsap.from('.hero h1, .hero-description, .hero-actions', {
        y: 12,
        opacity: 0.35,
        duration: 0.6,
        stagger: 0.075,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });
    }

    if (!('IntersectionObserver' in window)) return;
    const context = gsap.context(() => {});
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (target.contains(document.activeElement)) return;
        context.add(() => {
          gsap.from(target, {
            y: 16,
            opacity: 0.45,
            duration: 0.48,
            ease: 'power2.out',
            clearProps: 'transform,opacity'
          });
        });
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.service-card').forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      context.revert();
    };
  });
})();
