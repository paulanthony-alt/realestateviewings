# Design

## Directions considered

1. **Gallery editorial** (chosen). The look of an architecture monograph or a quiet property magazine:
   - limestone paper tones, charcoal type and one bronze accent;
   - a high-contrast serif for display and a neutral grotesque for text;
   - large photography, generous margins and hairline rules instead of boxes.

   It suits the product: the films are the hero, and the brand should feel like the people who care how a home is presented.
2. **Dark cinematic.** Near-black throughout, with film-festival typography. It is dramatic, but it reads as entertainment rather than service, harms long-form legibility, and makes forms and dashboards heavy. Its night palette is used selectively instead: the screening room, the hero and the studio console header.
3. **Product SaaS.** Cards, a bright accent and an illustration-led layout. It is efficient but generic: every AI-video tool looks like this, and the brief asked us to avoid exactly that.

## System

| Element | Specification |
| --- | --- |
| Type | Instrument Serif for display and Instrument Sans for text and UI. Both are under the SIL Open Font License and served by `next/font`. Fluid display sizes use `clamp()`. |
| Colour | Defined in `src/app/globals.css` (`@theme`): limestone `#f4f0e9`, paper, stone, taupe, ash `#615a51`, ink `#1c1a17`, night `#151412`, bronze `#80562f` and bronze-light `#c79f74`. Every text pair meets WCAG AA (4.5:1) on its intended background. |
| Layout | `.frame` sets the page margins, on a 12-column grid. Sections are separated by rules and tone, not cards. Labels are small caps with tracking. |
| Motion | Short rise and fade on entry, and an ambient hero film that pauses under `prefers-reduced-motion` or Save-Data and has a visible pause control. Films never autoplay with sound. |
| Avoided | Gradient text, glassmorphism, stock testimonials, invented stats or logos, and putting every section in a card. |

## Imagery provenance

Every image and film on the site is a **demonstration of a fictional house, "The Mesa House"**:

- it was modelled procedurally and rendered in Blender by `scripts/demo-media/render_scene.py`;
- the films are made from those stills with simple camera moves and dissolves by `scripts/demo-media/make_films.py`, with no AI generation;
- the site labels it as such wherever it appears, and the films say so on screen.

Replace it with real client work only with written portfolio consent; see `docs/OPERATIONS.md`.

## Accessibility

- A skip link, landmarks, and one `h1` per page.
- Visible focus styles, a focus-trapped mobile menu that closes on Escape and on route change, and labelled form fields with `aria-describedby` for hints and errors.
- Live regions announce upload progress and form status.
- Native video controls, and alt text on every image.
- Reduced-motion support.
- The customer timeline uses `aria-current="step"`.
