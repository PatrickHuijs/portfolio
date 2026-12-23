# Patrick Huijs 2027: site scripts

All JavaScript for the Patrick Huijs 2027 Webflow site (staging: ph-staging.webflow.io). Webflow loads one file from jsDelivr, pinned to a commit.

## Where things live

| What | Where |
|---|---|
| Libraries (Lenis, GSAP and plugins) | Webflow > Site settings > Custom code > Head |
| Site scripts | This repo: `src/modules/`, one file per feature, built into `dist/site.js` |
| Loader | Webflow > Site settings > Custom code > Footer: one `<script>` tag pointing at `dist/site.min.js` on jsDelivr |
| CSS (state and hide rules) | Webflow > Global Custom Code > Basics |

Each module starts with a comment naming the feature and its hooks (`data-` attributes).

## Change a script

1. Edit or add a file in `src/modules/` (filename order is load order).
2. Bump `version` in `package.json`.
3. `node build.mjs`
4. Commit and push.
5. In the Webflow footer, replace the commit hash in the jsDelivr URL with the new commit hash.
6. Publish to staging and check.

The URL format:

```
https://cdn.jsdelivr.net/gh/PatrickHuijs/portfolio@<commit>/dist/site.min.js
```

jsDelivr minifies `site.min.js` from `dist/site.js` automatically.

## Assets

`assets/logos-framed/`: client logos in Patrick's 300x200 frames (optically balanced), fill black, recoloured on the site by the LOGO COLOR script (`00-logo-color.js`), used in the home hero logo grid.

`assets/logos/`: client logos (cropped to the logo, fill black, recoloured on the site by the LOGO COLOR script), taken from the old patrickhuijs.com. Only here so Webflow can import them by URL; the site uses the copies in its Webflow assets.

`assets/case-visuals/`: full website screens for the case pages, exported from Figma as SVG and tagged with `data-how-anim` hooks, animated by `37-svg-visuals.js`. The site uses the copies in its Webflow assets.

`smarteeva-case-hero-layers.svg` holds the layers of the Smarteeva hero scene for `39-case-hero.js` (hooks explained there); `smarteeva-homepage-notes.svg` holds the handwritten notes for `40-case-compare.js`. The other `smarteeva-*.svg` files are product visuals: sharp images and shapes in layers, played by `37-svg-visuals.js` (or by `40-case-compare.js` for `smarteeva-product-after.svg`).
