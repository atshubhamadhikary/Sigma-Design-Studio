# Sigma-Design-Studio
S&amp;G Design Studio

Static portfolio website, version 4 from https://sigma-studio.atshubham.chatgpt.site (source commit 94484d0e88bfd85212ac9f78b87719c2e69b2e01).

## Run locally

From the extracted project directory with Python 3.8 or newer, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows use `py -3` in place of `python3`. Open http://127.0.0.1:8000/, http://127.0.0.1:8000/work/ and http://127.0.0.1:8000/everhope/ in a modern browser. Stop the server with Ctrl+C.

## Edit and deploy

Edit HTML, CSS and JavaScript directly in `dist/`, `dist/work/` and `dist/everhope/` (the Everhope case study, with its pictures in `dist/everhope/img/`). Keep `dist/assets/` alongside them for fonts, images, icons and video. No build, npm packages or environment variables are required. External profile and company links need internet access.

Publish the contents of `dist/` at the domain root. The included .openai/hosting.json identifies the original Sites project. A separate GitHub repo does not automatically update that site.

Any static host works: point it at this repository with no build command and `dist` as the output folder. Before the public launch, remove the `noindex,nofollow` robots tag from the three `index.html` files so search engines can list the site.
