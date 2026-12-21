# juliaavery.com — first generation

A single-page, static portfolio for Julia Avery (short-film director and writer). No build tools, no server, no database: plain HTML, CSS and JavaScript that deploys to GitHub Pages.

## What's in here

```
index.html               the one page (section shells; content is filled in from the data file)
404.html                 "Lost frame" not-found page
data/site.json           ALL content: name, bio, films, clips, scripts, awards, socials, email
assets/css/site.css      styles. Design tokens (colors, type, spacing) are at the very top.
assets/js/config.js      film-effect settings per section
assets/js/site.js        rendering + interactions
assets/js/film-fx.js     the film-effect library (Claude's package, used as provided)
assets/fonts/            self-hosted fonts: Inter (body), Cinzel (Roman-capital headlines), Bodoni Moda (labels)
assets/img/              WebP stills, YouTube thumbnails, splatter texture, social image
lab/                     FX Lab tuning page (noindex, not linked from the live nav)
tools/process-images.py  converts source stills to web WebP sizes
.github/workflows/deploy.yml  builds and pushes the site to iamabotama/JuliaAvery.com on push to main
docs/DEPLOY.md           how deploys work and the one-time setup
CNAME                    juliaavery.com
```

## Updating content

Everything is in `data/site.json`. Edit the text there; `index.html` doesn't need to change. Entries marked `"todo"` are placeholders waiting on Julia.

| Task | Where |
|---|---|
| Change the name on the site | `site.name` (the bio uses "Julia" so it stays correct) |
| Edit the bio, subline, headings | `about.bio`, `hero.teaser` (the hero subline), the `*_heading` objects |
| Change the hero headline | `hero.title_before` / `title_word` / `title_after`; the blue letter is `title_blue_index` and the drip falls from `title_drip_index` (a character position in `title_word`) |
| Add or reorder films | `films` array. `featured: true` gives the crimson title and a 2-column card; `wide: true` gives a 2-column card |
| Add a script teaser | `scripts` array. `drip: true` puts the blood drip on the title (only one should have it) |
| Show the Awards section | `awards.enabled`: `true` (fills in the nav tab too) |
| Add socials | `socials` array (`youtube`, `instagram`, `vimeo`, `imdb` icons exist) |
| Swap a still | change the image id (e.g. `"c14"`) in `films[].poster` / `gallery` / `scripts[].image` |

Image ids: `c01`–`c28` are the color stills, `bw01`–`bw12` are the black-and-white stills. To add new images, drop the files into one source folder (Julia's originals live in `/home/ubuntu/juliaavery/img`), run `IMG_SRC=/path/to/folder python3 tools/process-images.py` (the script writes into `assets/img/`), then add an entry to the gallery or a film.

## Tuning the film effects

`assets/js/film-fx.js` is Claude's effects package, loaded once with a deferred script tag at the end of `index.html` and used exactly as provided. It starts every element with `data-film-fx` on its own and lifts that section's content above its canvas.

- **Hero:** `filmstrip dust` is set as attributes on `<section id="home">` (three crossing strips, one animated frame in five: vampire, girl, screaming woman, door, street lamp; light dust). These are the spec values: `rows 3`, `filmstrip opacity 0.75`, `intensity 0.55`, `brightness 0.6`. Phones (≤720px) get `filmstrip opacity 0.5` so the strips stay behind the headline.
- **Other sections:** dust on About, films and Contact (Contact uses `mode="leader"`), flicker on Writing, plus a film strip behind About. These are set in `assets/js/config.js`, which `site.js` turns into the same `data-fx-*` attributes. The library also has `beam` and `fog` if you want them.
- Reduced motion, the 3-flashes-per-second strobe cap and off-screen pausing are all handled by the script; don't override them.

To tune them by eye, open **`/lab/`** on the deployed site (for example `https://juliaavery.com/lab/`):

- Drag the sliders; the real sections update live.
- **Save** keeps the settings in your browser (and applies them again next visit in the lab).
- **Copy settings** gives the `data-fx-*` line for a single section.
- **Copy / Download config.js** gives the complete settings file. Replace `assets/js/config.js` with it, or send it back to Manus and we'll bake it in.
- **Make share link** produces a `https://juliaavery.com/?fx=…` URL that shows the live site with those settings, handy for sharing a look before committing it.

The effects start a moment after the page loads (on first scroll/interaction, or after 4 seconds) so they don't slow the first paint. With reduced motion they draw one still frame and stop. The strobe is capped at 3 flashes per second.

## Restyling

Colors, type sizes, spacing, radius and easing are CSS variables in `:root` at the top of `assets/css/site.css`. Change those to shift the whole look; component rules below them follow the tokens.

Fonts are three self-hosted variable files (SIL Open Font License): Inter for body text, **Cinzel** for the Roman-inscription capitals used for headlines, film titles and the name, and **Bodoni Moda** for widely spaced labels (eyebrows, nav, buttons). Swap `--font-display` / `--font-label` in `:root` to change the headline or label face; `--display-weight` and `--display-track` tune how heavy and how spaced the capitals are.

## Placeholders to replace before launch

1. **Name.** Site uses "Julia Avery" (from the domain). Her materials use Julia Scher. Change `site.name` if needed.
2. **Portrait.** The About image is Julia's Polaroid-style photo (still tagged as a placeholder). When a professional portrait arrives, swap it in and set `portrait_todo: false` to hide the tag.
3. **Film mappings.** Stills were unlabeled. Woman In Red, Punching Bag and New Year's Eve posters are best guesses; Luna is tentatively matched to the black-and-white set. Runtimes and genres are placeholders ("Runtime TBC" / short, thriller, drama).
4. **Find A Penny** has no still yet; it shows a placeholder poster.
5. **Clip durations** are not shown (YouTube blocked automated metadata). Fill `clips[].duration`, e.g. `"12:04"`.
6. **Awards** are hidden (`awards.enabled: false`). The items need the script or film each award belongs to.
7. **Pull quotes** come from Julia's own bio and script summaries; more are welcome.
8. **Email reveal.** The email is stored base64-encoded, never in plain text, and shown after a "Reveal email" click. Add a Cloudflare Turnstile site key in `site.turnstile_site_key` to turn on the CAPTCHA check (free at dash.cloudflare.com → Turnstile). Without a key the button just reveals after a short pause.
9. **Lab.** `/lab/` is shipped but `noindex` and robots-disallowed. Delete the folder before launch if you don't want it public.

## Deploying

This repo is the source. Every push to `main` runs `.github/workflows/deploy.yml`, which validates `data/site.json`, copies the site (everything except `.github/`, `docs/`, `tools/` and this README) into `iamabotama/JuliaAvery.com`, and GitHub Pages serves that repo at https://juliaavery.com. Don't edit `JuliaAvery.com` by hand; each deploy replaces it.

One-time setup (token secret, Pages settings, IONOS DNS) is in [docs/DEPLOY.md](docs/DEPLOY.md).

## Performance and accessibility

Lighthouse (mobile, local run): Performance 98, Accessibility 100, Best Practices 100, SEO 100. Fonts are self-hosted and preloaded, images are WebP with lazy loading, YouTube players load only when clicked (via `youtube-nocookie.com`), and all motion respects `prefers-reduced-motion`.
