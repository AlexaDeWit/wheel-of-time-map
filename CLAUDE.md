Read `docs/BUILD.md` for the rules and who owns which folder, and `docs/ENGINE.md` before writing a layer, style or landmark. `src/contracts.ts` wins over prose.

- Colours, light and textures live only in `src/styles/<id>/`. A test enforces it.
- Never edit `public/world/` or `public/test-world/` by hand.
- Before writing any text that people will read, from a place card to a button to these docs, read `docs/VOICE.md`.
- The map has a date. Anything true for only part of the story gets one, and nothing hints at books a visitor hasn't opened: `docs/TIME.md`.
- `npm run check` must pass before a merge. While working, run only what your change touches.
- Text for readers says what the books say, what is inferred and what is invented, and never blurs them.
