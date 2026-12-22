# Card Shot

Turn a screenshot into a neat picture for a website or post. Nothing gets uploaded.

**Try it:** https://oma-afox.github.io/arthur-fox-consulting/experiments/card-shot/

## How it works

Drop in, paste or choose a picture. Pick a shape and a background, drag to choose which part shows, and download a PNG. A security rule in `index.html` stops the page from sending data anywhere.

## Files

Plain HTML, CSS and JavaScript. There is nothing to install or build.

- `main.js`: everything is drawn on one canvas by `draw()`.

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/card-shot/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.

## Next

This is a first version. Ideas for making it better:

- Phone and laptop frames
- Several pictures at once
- Copy straight to the clipboard
