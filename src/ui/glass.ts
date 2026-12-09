// A soft reflection follows a fine pointer across the surface and fades on exit.
export function lightGlass(parent: HTMLElement): void {
  const canReflect = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let surface: HTMLElement | null = null;
  let frame = 0;
  let x = 0, y = 0;
  const clear = () => {
    if (surface) surface.removeAttribute('data-lit');
    surface = null;
  };
  parent.addEventListener('pointermove', event => {
    if (!canReflect.matches || event.pointerType !== 'mouse') return;
    const next = event.target instanceof Element ? event.target.closest<HTMLElement>('.glass') : null;
    if (next !== surface) {
      clear();
      surface = next;
    }
    if (!surface) return;
    x = event.clientX;
    y = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!surface) return;
      const bounds = surface.getBoundingClientRect();
      surface.style.setProperty('--shine-x', (x - bounds.left) + 'px');
      surface.style.setProperty('--shine-y', (y - bounds.top) + 'px');
      surface.setAttribute('data-lit', '');
    });
  }, { passive: true });
  parent.addEventListener('pointerleave', clear);
  canReflect.addEventListener('change', clear);
}
