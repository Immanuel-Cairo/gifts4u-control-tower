# sv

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

## Control Tower (R32-US-01)

De route `/control-tower` toont bevestigde orders en afzonderlijke open uitzonderingen met een verbonden supply chain. Start de [Control Tower-service](../../backend/control-tower-service/README.md) en API-gateway, stel `GATEWAY_SERVICE_API_URL` in en open de pagina; er is voorlopig geen aanmelding nodig. De importpagina (`/import`) gebruikt dezelfde Control Tower-navigatie. Vernieuwen haalt actuele gegevens op; er wordt geen voortgang verzonnen.

De Control Tower heeft een eigen routelayout volgens `products/prototype`: donkere zijbalk, limoen/paarse accenten, overzichtscijfers en een ordertabel. De keten loopt op desktop horizontaal en op mobiel verticaal. Cijfers worden uitsluitend uit ontvangen gegevens afgeleid; bij ontbrekende toegang of uitval staat er een streepje. De overige routes, waaronder Import, behouden hun bestaande layout.

Voor deze story worden geen frontendtests toegevoegd. De CI controleert `npm run check` en `npm run build`; de lintcommando's in `.github/workflows/ci.yml` controleren de storybestanden. De ontvangende API en gateway hebben backendtests.
