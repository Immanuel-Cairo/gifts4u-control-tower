# Hongkong Service

De Hongkong-service registreert aankomende importpartijen. De backend is een zelfstandige Express/TypeScript API met een eigen SQLite-database; de registratiepagina staat in de aparte Svelte-frontend.

## Starten

Vanuit `code/backend/hongkong-service`:

```powershell
Copy-Item .env.example .env
npm ci
npm run prisma:deploy
npm run dev
```

De API draait op `http://localhost:4004`. Start voor de pagina ook de Svelte-app in `code/frontend/svelte` met `npm run dev`. Stel daar `HONGKONG_SERVICE_API_URL=http://localhost:4004` in.

## API

- `POST /import/shipments` registreert leverancier, uniek zendingnummer en een of meer SKU-regels. Het interne `lotId` wordt gegenereerd. Succes geeft `201`; een dubbel zendingnummer `409`.
- `GET /import/shipments` geeft geregistreerde partijen terug.
- `GET /health` is de healthcheck.

Voorbeeld:

```json
{
  "supplier": "Supplier HK Ltd",
  "shipmentReference": "HK-204",
  "lines": [{ "sku": "MOK-01", "quantity": 500 }]
}
```

Een registratie legt aankomende voorraad traceerbaar vast; zij boekt geen fysieke voorraad in het magazijn.

## Tests en database

```powershell
npm run lint
npm run build
npm test
npm run test:api
```

De smoketest vereist een draaiende service en controleert health en de partijenlijst zonder data toe te voegen. De database staat standaard in `data/database.sqlite`. Gebruik `npm run prisma:migrate -- --name <naam>` voor een nieuwe migratie; Docker past aanwezige migraties bij het starten toe.
