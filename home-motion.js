/** @param {Element} home */
export function mountHomeMotion(home) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return () => {};

  /** @type {Set<Animation>} */
  const animations = new Set();

  /** @param {Element} element @param {Keyframe[]} frames @param {number} delay */
  function play(element, frames, delay) {
    if (reducedMotion.matches || element.contains(document.activeElement)) return;
    const animation = element.animate(frames, {
      duration: 540,
      delay,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "backwards",
    });
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
  }

  function cancelAnimations() {
    animations.forEach(animation => animation.cancel());
  }

  /** @param {FocusEvent} event */
  function revealOnFocus(event) {
    if (!(event.target instanceof Element)) return;
    const focused = event.target;
    animations.forEach(animation => {
      const target = animation.effect instanceof KeyframeEffect && animation.effect.target;
      if (target?.contains(focused)) animation.cancel();
    });
  }

  const rise = [{ opacity: 0.15, translate: "0 22px" }, { opacity: 1, translate: "0 0" }];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const element = entry.target;
      const isImage = element.matches(".training-image img");
      const cardIndex = element.parentElement
        ? [...element.parentElement.children].indexOf(element)
        : 0;
      const delay = element.matches(".catalog-section-heading, .training-image img, .training-copy")
        ? 0
        : Math.min(cardIndex, 4) * 55;
      const frames = isImage
        ? [{ opacity: 0.45, clipPath: "inset(0 0 12% 0)" }, { opacity: 1, clipPath: "inset(0)" }]
        : rise;
      play(element, frames, delay);
    }
  }, { threshold: 0.12 });

  const hero = home.querySelector(".hero-copy");
  if (hero && hero.getBoundingClientRect().bottom > 0) {
    [...hero.children].forEach((element, index) => play(element, rise, index * 65));
  }

  home.querySelectorAll(
    ".catalog-section-heading, .objective-grid > *, .cards > .card, .amazon-promo-card, .training-copy, .training-image img, .review-grid > .review-card"
  ).forEach(element => {
    const rect = element.getBoundingClientRect();
    if (rect.top >= window.innerHeight * 0.85) observer.observe(element);
  });

  reducedMotion.addEventListener("change", cancelAnimations);
  home.addEventListener("focusin", revealOnFocus);
  return () => {
    observer.disconnect();
    cancelAnimations();
    reducedMotion.removeEventListener("change", cancelAnimations);
    home.removeEventListener("focusin", revealOnFocus);
  };
}
