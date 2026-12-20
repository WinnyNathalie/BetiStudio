# BetiStudio

BetiStudio is a local-first photo editor in development. Start with `npm install` and `npm run dev`; open the local URL printed by Vite. Select the sample photo or import JPEG, PNG or WebP. The current editor supports basic light and color adjustments, centered crop, rotation, flips, comparison, history and JPEG/PNG/WebP download. See [known limitations](docs/KNOWN_LIMITATIONS.md) before use.

The original is not overwritten. Edits exist only in memory and are lost when leaving the editor or reloading. There is no automatic upload or account. Plus Jakarta Sans is bundled locally. The sample image source and design audit are in [designs.md](designs.md); supplied mascot assets are stored unmodified in `public/mascot`.

Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` for validation. Static build output is in `dist`.
