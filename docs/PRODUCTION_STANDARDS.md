# Production standards

The film must show the property the buyer will actually visit.

## Never

- Add, remove, enlarge or relocate rooms, windows, fixtures, furniture or landscaping.
- Widen spaces, alter views, change materials or finishes, or invent exterior surroundings.
- Use motion that reveals areas not visible in the source photograph, because generated content there is invented.
- Describe a film as filmed or recorded on site. These are films made from photographs.
- Use music without a recorded licence.

## Allowed

- Camera movement within the photographed space: push, pull, drift, rise and parallax.
- Sequencing, pacing, transitions and colour grading consistent with the photographs.
- Titles, the agent's branding and an end card.
- Subtle natural motion only when it doesn't change the property. Disclose it as AI motion.

## QA checklist

Each item is required before anything is published. The source is `src/lib/domain/qa.ts`.

1. **Property accuracy:** nothing added, enlarged or removed.
2. **Architectural consistency:** lines, openings and geometry stay stable through motion.
3. **Key listing features** the customer asked to highlight appear clearly.
4. **No visual artifacts:** no warping, flicker, smearing or hallucinated detail. Check edges, railings, text and reflections frame by frame on slow moves.
5. **Branding accuracy:** names, logo, colours and contact line.
6. **Music licence** recorded in the plan.
7. **Typography:** spelling, safe areas and timing.
8. **Aspect ratio:** each format composed for its own frame, not centre-cropped blindly.
9. **Output:** resolution, bitrate and codec meet the delivery spec. Target H.264 MP4 at 1080p, plus 1080×1920 for vertical.

Discard any generation attempt that fails items 1, 2 or 4, and log the reason.

## Disclosure

- Deliverables flagged as containing AI motion show the customer: "Includes AI-generated motion from still photographs."
- The order acknowledgements require the customer to accept that AI-assisted motion may be used, and to review the film for accuracy before publishing it.
- Recommend that agents keep a short disclosure with published films. Local MLS and advertising rules on altered media vary.
