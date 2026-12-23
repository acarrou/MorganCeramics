# Morgan Ceramics

[Explore the pottery collection](https://www.adrien-carrou.dev/MorganCeramics/)

Morgan makes small batches of mugs, bowls, dishes and sculptural vases. The portfolio includes photos of her pieces, a look at the wheel and occasional visits from Bugs, her pearl-wearing pug.

## GitHub Pages

Each push to `main` builds a static portfolio with the React components from the storefront. GitHub Actions publishes only `preview/MorganCeramics/`. The collection supports search, category filters, alternate photos and favorites saved in the visitor’s browser. Every piece has a direct link that works on refresh.

To preview it locally with Node.js 24 and Python 3, run

```sh
npm ci
npm run check
npm run build:pages
python3 -m http.server 5764 --bind 127.0.0.1 --directory preview
```

Open [the local portfolio](http://127.0.0.1:5764/MorganCeramics/). The collection comes from `lib/shop.ts` and the images in `public/images/`. Studio changes on the separate hosted site do not sync to this snapshot.

## Hosted application

The same source includes the full server application. Use `npm run dev` for local development and `npm run build` for the Worker build. It depends on a trusted authentication gateway, a server-side owner setting, D1 with the included migrations, and R2 for uploads. The host must remove client-supplied identity headers before adding authenticated identity. The local preview uses a synthetic account.

GitHub Pages serves the portfolio only. Sign-in, uploads, order requests, checkout and private data stay on the separate host. Keep deployment identity, secrets, staff settings and database contents outside the repository.
