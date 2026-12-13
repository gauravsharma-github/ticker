// Responsive breakpoints shared by JS renderers (CSS uses the same values in desktop.css).
const desk = matchMedia('(min-width: 1024px)');
const rail = matchMedia('(min-width: 1280px)');

/** Desktop dashboard layout (sidebar, KPI tiles, multi-column content). */
export const isDesktop = () => desk.matches;
/** Wide desktop: also show the right-hand rail. */
export const hasRail = () => rail.matches;

export function onBreakpoint(fn) {
  desk.addEventListener('change', fn);
  rail.addEventListener('change', fn);
}
