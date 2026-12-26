# mohammed-alabdi.github.io

Mohammed Alabdi’s medical and dental video editing portfolio. This site runs on static HTML, CSS and JavaScript, with local fonts and images. It needs no build step.

## Publish

1. Put the contents of this folder in the root of the `main` branch of `mohammed-alabdi/mohammed-alabdi.github.io`. Keep `index.html` beside the two JSON files and the `assets` directory.
2. In [GitHub Pages settings](https://github.com/mohammed-alabdi/mohammed-alabdi.github.io/settings/pages), select **Deploy from a branch**, **main**, and **/(root)**. Save.
3. Once deployment finishes, visit [the portfolio](https://mohammed-alabdi.github.io/). Check the videos and contact links in a regular browser.

## Update content

- **Projects** — In `projects.json`, duplicate an existing project and edit its title, description, YouTube URL, thumbnail path and category. Use `talking-head` or `before-after`. Put 9×16 WebP thumbnails in `assets/thumbnails/`. Allow embedding on YouTube. Anyone visiting the site can see the video links.
- **Order** — Lower numbers in `priority` appear first. The site initially shows three items on desktop and two at narrower widths. Set `hidden` to true to hide a card. Remove private entries and files from the public repository entirely.
- **Profile** — Edit `profile.json` for the biography, image, email, international WhatsApp number, LinkedIn URL and CV path. Put images in `assets/images/` and the PDF in `assets/documents/`. Use relative paths with matching capitalization.
- **Preview** — From the root, run `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). The page loads JSON over HTTP. Commit changes to `main` to update the live site.

Inter and Manrope license files are in `assets/fonts/`.
