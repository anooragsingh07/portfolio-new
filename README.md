# Anoorag Singh — Minimal Portfolio

A static personal portfolio inspired by [Amrit’s portfolio](https://amritwt.me/), with Anoorag’s own projects, writing, and résumé. The design uses a 624px content column, self-hosted Inter, a dark background, compact project rows, and a floating navigation dock.

This project lives in a separate copy. The original `anoorag singh.me` folder is unchanged. The previous desktop design is saved beside this folder as `anoorag-desktop-portfolio-backup-20261205.zip`.

## Run locally

From this folder, with Node.js 20 or newer:

```sh
npm run dev
```

Open [the local preview](http://127.0.0.1:4173/). No dependency installation is needed. Leave the server running while reviewing the site; Ctrl+C stops a server started in your terminal. Use the HTTP preview instead of opening HTML files directly so SVG icons and clipboard features work consistently.

```sh
npm run build   # Generate pages and the dist/ deployment folder
npm test        # Validate the generated site
npm run preview # Serve an existing build
```

Run the build again after changing source files, then refresh the browser.

## Included

- Six featured projects and a searchable archive of 11 projects: the ten preserved projects plus the PRMS project from the supplied résumé. Category filters and native expandable details keep browsing simple.
- Five preserved articles, a writing archive, and next-article navigation.
- Light and dark themes saved locally, Ctrl/Cmd+K page and project search, and a copy-email button.
- A pointer-reactive astronaut companion that opens **Orbit Break**, a 20-second star-catching game. Move with the pointer, touch, arrow keys, or A/D; pause and resume during a round. The high score is saved in the browser.
- The latest supplied résumé, plus GitHub, LinkedIn, Codolio, Medium, and X links.
- Keyboard focus styles, a skip link, reduced-motion support, and responsive layouts.
- No runtime dependencies, API keys, backend, or external font requests. Inter and its SIL Open Font License are bundled locally.

Project source and demo links appear only when available. PRMS links to the supplied résumé. Email links open the visitor’s email application; the site does not send messages itself.

## Publish on GitHub Pages

The included [Pages workflow](.github/workflows/pages.yml) builds, validates, and deploys `dist/` using GitHub Actions.

1. Create a repository and upload or push this folder’s source files to its `main` branch. Include the hidden `.github` directory. Omit `dist/`, `qa/`, `tmp/`, and `github-pages-upload.zip`.
2. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
3. Push a change to `main`, or open **Actions → Build and deploy portfolio to GitHub Pages → Run workflow**.
4. Use the deployment URL shown when the workflow succeeds. The workflow supplies the actual Pages URL to the build, including any repository subdirectory.

The local default in `site.config.json` is `https://anooragsingh07.github.io/portfolio-new`. No custom domain is required. This copy has not been pushed or published.

### Static upload alternative

`github-pages-upload.zip` contains the built site. Extract it and upload **its contents**, including `.nojekyll`, to the root of a repository. Select **Deploy from a branch → main → /(root)** in Pages settings. Upload the extracted files, not the ZIP itself or a containing folder.

Before using a different Pages URL, update `siteUrl` in `site.config.json` and run `npm run build`. Upload the resulting `dist/` contents or recreate the ZIP from those files. This updates canonical URLs, the sitemap, and the 404 return link. Rebuild and repackage after later edits, too.

## Edit the portfolio

| File | Purpose |
| --- | --- |
| `source/index.html` | Homepage text, biography, education, skills, and contact details |
| `content/projects.json` | Project descriptions, categories, technologies, and available links |
| `content/posts.json` | Article titles, dates, excerpts, and bodies |
| `assets/folio.css` | Layout, typography, themes, and responsive styles |
| `assets/folio.js` | Theme, filtering, keyboard search, and email-copy behavior |
| `assets/orbit.css` and `assets/orbit.js` | Astronaut companion, game styling, controls, and scoring |
| `assets/icons.svg` | Local vector icons |
| `assets/fonts/` | Inter font and its license |
| `resume/Resume.pdf` | Latest supplied résumé; replace at the same path to update it |
| `site.config.json` | Default public URL for local builds |
| `tools/build.cjs` | Featured-project selection and static page generation |

The root `index.html`, `projects.html`, and `blog/*.html` are generated. Edit their sources above and rebuild. The build clears only this project’s `dist/` directory and copies an explicit list of public files.

## Verification

Run `npm run build` followed by `npm test`. Validation checks local resources, links and anchors, unique IDs, metadata, project entries, the PDF, the bundled font and license, sitemap coverage, and JavaScript syntax.

Browser review should cover narrow and wide layouts, native project details, category filters, empty search results, keyboard navigation, theme persistence, email copying, and Orbit Break controls. The local server also serves the site under [the subfolder preview](http://127.0.0.1:4173/portfolio-test/) for checking GitHub project-page paths.

MIT License for the project; see `LICENSE`. Inter uses the SIL Open Font License in `assets/fonts/OFL.txt`.

