/*
 * juliaavery.com — film effect settings.
 * Edit values here to change how each section's background feels.
 * Tune live at /lab/ (sliders + save + copy), then paste the exported values back here.
 *
 * Sections are matched by id. Each section maps effect name -> options.
 * Effects: dust | flicker | filmstrip | beam | fog  (see assets/js/film-fx.js header)
 * Shared options: intensity, brightness, opacity, speed, blend, z
 * dust: mode ("dark" | "leader"), fps, hairs, scratches, grain
 * flicker: strobe (0-1), tint ("cool" | "warm" | "crimson"), apparition, spotlight
 * filmstrip: rows (1-3), angle, size (0.1-0.6), pxPerSec, parallax, crimson
 * beam: spread, follow, origin [x,y], target [x,y]
 * filmstrip (new): every (one animated frame per N), events (vampire, girl, scream, door, lamp)
 * fog: layers, direction, pxPerSec, size
 */
window.SITE_FX = {
  // hero: no effects, so the opening photo stays clean (Julia, Dec 2026). The film strip lives in About (single strip).
  about: {
    filmstrip: { intensity: 0.65, brightness: 0.85, opacity: 0.62, speed: 1, rows: 1, angle: -6, size: 0.34, pxPerSec: 70, parallax: 0.4 },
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
