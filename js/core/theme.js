// Applies dark/light mode and the accent (app theme) color to the document.
import { onColor } from './dom.js';

const media = matchMedia('(prefers-color-scheme: light)');

export function applyTheme(settings) {
  const root = document.documentElement;
  const mode = settings.theme === 'system' ? (media.matches ? 'light' : 'dark') : settings.theme || 'dark';
  let accent = settings.accent || '#FFDB0D';
  if (mode === 'light' && accent.toUpperCase() === '#FFFFFF') accent = '#121212';
  root.dataset.theme = mode;
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--on-accent', onColor(accent));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = mode === 'light' ? '#F5F5F3' : '#000000';
}

export function watchSystemTheme(getSettings) {
  media.addEventListener('change', () => applyTheme(getSettings()));
}
