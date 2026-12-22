# Card Shot

Turn a screenshot into a neat picture for a website or post. Nothing gets uploaded.

**Try it:** https://oma-afox.github.io/arthur-fox-consulting/experiments/card-shot/

## How it works

Drop in, paste or choose a picture. Start from a ready-made look, or pick a browser, phone or laptop frame, a background and a caption, and tilt it in 3D. Then download a PNG or copy it. A security rule in `index.html` stops the page from sending data anywhere.

## Files

HTML, CSS and JavaScript. There is nothing to install or build.

- `main.js`: the looks, frames, backgrounds and controls. Everything is drawn on one canvas.
- `tilt.js`: draws the picture at an angle using the graphics card.

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/card-shot/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.

## Next

Ideas for making it better:

- Several pictures in one
- Remember your favourite look
- Pick background colours from the picture
