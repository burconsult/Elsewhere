# elsewhere✦

> **Small escapes from reality.**
>
> Open 24/7, in no particular time zone.

There’s a vending machine at the far end of an ordinary Tuesday. It takes no money. It takes **a little time**. In exchange, you might get an island with no signal, a planet all to yourself, or a cactus with a ballet career.

[![A cream-and-red enamel vending machine with six miniature worlds behind glass](./screenshots/elsewhere-detail-day.png)](./screenshots/elsewhere-detail-landing.png)

## Instructions, in the unlikely event you need them

1. **Insert a little time.** Drag a coin to the slot, or tap it in. The machine accepts a keyboard just as readily.
2. **Pull the lever.** Watch one of the **72 hand-built 3D miniatures** leave its shelf, rattle down the chute, and land in the collection tray.
3. **Pick it up.** Turn it around, make gravity reconsider, or take home a postcard. Find all 72 and the machine will issue **Form Ø–72**, your printable permission to go nowhere.

There are **12 cabinets**. Choose one for your next draw, or let the machine shuffle them while looking for things you haven’t found. There are also four kinds of weather: **Day**, **Dark**, **Haze**, and **WTF**. The edition desk lets you inspect all six finishes without having to find them first. No one should have to win permission to look at a porcelain lighthouse.

[Browse the 72-specimen register](./screenshots/elsewhere-all-72.png) · [Inspect the porcelain pressing](./screenshots/elsewhere-detail-japan.png) · [See the final receipt](./screenshots/elsewhere-final-receipt.png)

Your collection and settings live in this browser. **Export a passport** before moving to a new browser or address, then import it to bring your finds, favorites, and certificates along. No account, API key, or actual currency required.

## For the person behind the machine

With Node.js 22 or newer:

```sh
npm ci
npm run dev -- --port 4173
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). For the production cabinet, run `npm run build` and `npm run preview -- --port 4174`.

Elsewhere is a static Vite site made with React, TypeScript, and Three.js. To put it on Vercel, import [`burconsult/Elsewhere`](https://github.com/burconsult/Elsewhere) from `main`. The build settings are in `vercel.json`; leave the environment variables empty.

[Cabinet field notes](./ELSEWHERE.md) · [Deployment and checks](./RELEASE.md)

---

*Nothing urgent inside.*
