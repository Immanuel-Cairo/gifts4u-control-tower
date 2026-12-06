# sv

## DHL-zendingen (R21-US-01 / #127)

Kopieer `.env.example` naar `.env` en stel `GATEWAY_SERVICE_API_URL` in. Start de gateway en DHL-service, voer `npm ci` en `npm run dev` uit en open `/dhl`. Met de bestaande `token`-sessiecookie van een ingelogde DHL-gebruiker kun je een ordernummer opzoeken. De DHL-service controleert de token; een rolcookie geeft geen toegang. Zie de [DHL README](../../backend/dhl-service/README.md) voor provisioning en configuratie. Deze story voegt geen nieuw inlogscherm of demoaccounts toe.

Het scherm toont alle bestaande zendingen voor het exacte ordernummer, inclusief bestemming, vervoersfase en ETA als schatting in Nederlandse tijd. Ontbrekende ETA, een onbekende order, verlopen sessie, verkeerde rol en verbindingsproblemen worden afzonderlijk getoond. De informatiehiërarchie volgt `products/prototype`; alleen DHL-routes hebben de gevraagde geel-rode DHL-uitstraling. De gedeelde DHL-layout houdt de fysieke keten en transportverbindingen steeds zichtbaar. De leesprojectie en ontwerpkeuzes staan in `products/fds/api/dhl.md`.

Controleer met `npm run check`, `npm run lint:dhl`, `npm test` en `npm run build`. GitHub Actions voert deze controles eveneens uit; `lint:dhl` controleert de nieuwe DHL-bestanden zonder de bestaande frontend-scaffolding te herformatteren.

Na een build controleert `npm run test:browser` de DHL-vormgeving, ketenweergave, mobiele layout, zoeken en afbakening ten opzichte van de homepage. Installeer vooraf Chromium met `npx playwright install chromium` of gebruik lokaal `PLAYWRIGHT_CHANNEL=msedge`. De browsertests starten een afzonderlijke fixture-API op 4198 en frontend-preview op 4187; de fixture is alleen testdata en vervangt geen echte DHL-koppeling.

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.1.1 create --template minimal --types ts --add eslint prettier tailwindcss="plugins:typography" --install npm svelte
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
