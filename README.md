# swarm-deploy.dev

Hugo builds the static site for [Swarm Deploy](https://swarm-deploy.dev/). Use [Hugo 0.173.1](https://github.com/gohugoio/hugo/releases/tag/v0.173.1) to match CI. The standard edition is sufficient.

```sh
hugo server
```

Open http://localhost:1313/. Run `hugo --minify --panicOnWarning` to build the production site in `public/`. Check the affected pages at desktop and mobile widths.

## Editing

- Put guides in `content/guides/` and comparisons in `content/compare/`. Set a title, description and weight in front matter. Use `contents: true` for a table of contents.
- Edit the landing page in `layouts/home.html` and its metadata in `content/_index.md`. Shared navigation lives in `layouts/_partials/`.
- Keep the demo commands in sync with [deploy-examples/01-basic](https://github.com/swarm-deploy/deploy-examples/tree/main/01-basic). Copy reads the rendered block directly.
- Capture UI screenshots using [the mock API](https://github.com/swarm-deploy/swarm-deploy/blob/master/ui/README.md) with synthetic data. The current images use the UI at `1cab0726` and demo fixtures for the user, stack and graph. Store WebP files in `static/screenshots/`. Export `static/og-image.svg` to a 1200×630 PNG when the preview changes.

## GitHub Pages

Before merging the migration, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. Keep the custom domain set to `swarm-deploy.dev`. Publishing the source branch directly would expose the Hugo source without a built homepage.

Pull requests build the site. Pushes to `main` and manual runs on `main` publish `public/`. The custom domain file, sitemap and robots.txt are included in the output.
