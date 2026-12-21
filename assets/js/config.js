/*
 * juliaavery.com — film effect settings.
 * Edit values here to change how each section's background feels.
 * Tune live at /lab/ (sliders + save + copy), then paste the exported values back here.
 *
 * Sections are matched by id. Each section maps effect name -> options.
 * Effects: dust | flicker | filmstrip | beam  (see assets/js/film-fx.js header)
 * Shared options: intensity, brightness, opacity, speed, blend, z
 * dust: mode ("dark" | "leader"), fps, hairs, scratches, grain
 * flicker: strobe (0-1), tint ("cool" | "warm" | "crimson"), apparition, spotlight
 * filmstrip: rows (1-3), angle, size (0.1-0.6), pxPerSec, parallax, crimson
 * beam: spread, follow, origin [x,y], target [x,y]
 */
window.SITE_FX = {
  hero: {
    filmstrip: { intensity: 0.35, brightness: 0.45, opacity: 0.3, speed: 0.8, rows: 1, angle: -7, size: 0.22, pxPerSec: 36, parallax: 0.3 },
    dust: { intensity: 0.4, brightness: 0.5, opacity: 0.8, speed: 1 }
  },
  'about-beam': {
    beam: { intensity: 0.45, brightness: 0.55, spread: 0.4, origin: [1.02, -0.05], target: [0.72, 0.45], follow: true },
    dust: { intensity: 0.25, brightness: 0.45, opacity: 0.7, speed: 1 }
  },
  films: {
    dust: { intensity: 0.15, brightness: 0.35, opacity: 0.6, speed: 1 }
  },
  'writing': {
    flicker: { intensity: 0.35, brightness: 0.5, strobe: 0.3, tint: 'cool', opacity: 0.8, speed: 1 }
  },
  contact: {
    dust: { mode: 'leader', intensity: 0.5, brightness: 0.72, opacity: 1, speed: 1 }
  }
};
