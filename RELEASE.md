# Elsewhere — instructions for moving the cabinet

Elsewhere is a standalone static site. It has no server functions, secrets, or backend.

## Make sure nothing rattles

Use Node.js 22 or newer.

```sh
npm ci
npm run build
npm run test:collection
npx playwright install chromium
npm run test:e2e -- --workers=2
npm run preview -- --port 4174
```

Check the four atmospheres at `/`, then insert a coin, pull the lever, and pick up the specimen. Try touch and keyboard, reduced motion and mute, a postcard download, the edition desk, and passport import/export. The final receipt unlocks at 72 finds and downloads as a 1200 × 1500 PNG, suitable for an 8 × 10-inch print.

## Give it an address

In Vercel, choose **Add New → Project** and import [`burconsult/Elsewhere`](https://github.com/burconsult/Elsewhere) with `main` as the production branch. Keep the repository root as the **Root Directory**. The included `vercel.json` sets **Vite**, `npm run build`, and `dist`. No environment variables are needed. On another static host, publish `dist` as-is.

The public address is [elsewhere-machine.vercel.app](https://elsewhere-machine.vercel.app/). The share card is [`public/elsewhere-share.jpg`](./public/elsewhere-share.jpg) (1200 × 630). If the public address changes, update the absolute URLs in `index.html`, `public/robots.txt`, and `public/sitemap.xml` together. If the card changes, use a new image filename in the share tags so platforms can pick up the new art rather than the cached image.

A collection belongs to one browser and origin, not to the address of the machine forever. Export a passport before moving to a new URL and import it after you arrive. **Catalogue maintenance** is deliberately tucked away in the archive; a local reset can only be undone with a saved passport.
