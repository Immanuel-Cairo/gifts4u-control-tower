# Control Tower-service

R32-US-01 / [#149](https://github.com/Immanuel-Cairo/gifts4u-control-tower/issues/149): ontvang een uitzondering zonder de bevestigde orderstatus te veranderen. De service volgt de Express/TypeScript-structuur van de andere backendservices. De frontend staat uitsluitend in `code/frontend/svelte`, op `/control-tower`.

## Lokaal starten

Gebruik Node 24. Kopieer `.env.example` naar `.env` en vul de secrets in:

```sh
npm ci
npm run build
npm start
```

- `PORT`: standaard 4005.
- `DATABASE_PATH`: standaard `.data/control-tower.sqlite`. Gebruik een blijvend volume; de service maakt ontbrekende tabellen bij de start aan.
- `JWT_SECRET`: gelijk aan auth-service. De leesroutes vereisen een geverifieerde ADMIN-JWT met `sub` en `exp`. Er worden geen gebruikers of sessies aangemaakt.
- `WEBSHOP_SERVICE_TOKEN`: aparte sleutel van minimaal 24 tekens voor de bestaande `order.received`-ontvangst via `X-Service-Key`.
- `DHL_SERVICE_TOKEN` en `PRINTZ_SERVICE_TOKEN`: verschillende sleutels van minimaal 24 tekens voor brongebonden Bearer-authenticatie van partnerevents. DHL gebruikt dezelfde waarde in `CONTROL_TOWER_TOKEN` en stelt `CONTROL_TOWER_PARTNER_EVENTS_URL` in op `http://localhost:3000/control-tower/partner-events`.

Ontbrekende configuratie blokkeert de betreffende beveiligde route met 503. Het health-endpoint blijft beschikbaar. Gegevens en sleutels horen niet in Git.

Start de API-gateway met `CONTROL_TOWER_SERVICE_URL=http://localhost:4005`. Start in `code/frontend/svelte` de bestaande app met `GATEWAY_SERVICE_API_URL=http://localhost:3000` en `npm run dev`. Open `/control-tower` met een bestaande beheerderssessie. De Svelte-server stuurt de sessie door naar de gateway; de backend controleert de rol. De gedeelde API-helper behoudt bestaande publieke aanroepen en kan nu ook requestheaders doorgeven.

`code/backend/docker-compose.yml` bevat de service met een eigen volume. De Svelte-app start afzonderlijk. Dit is geen productie-uitrol; een loginpagina en overige Control Tower-stories vallen buiten deze wijziging.

## Contract en opslag

- `GET /health`
- `POST /control-tower/events`: bestaande OrderReceived-ontvangst van webshop.
- `POST /control-tower/partner-events`: `exception.raised` van DHL of Printz.
- `GET /control-tower/orders` en `GET /control-tower/exceptions?state=open`: alleen ADMIN.

Zie [contract en acceptatie](../../../products/fds/api/control-tower-exceptions.md). Ontvangst en projectie worden atomair opgeslagen met de ingebouwde Node 24 SQLite-driver. Het bestaande SQLite-schema en de oorspronkelijke feiten blijven behouden; een nieuw ORM-schema zou hier een onnodige gegevensmigratie vereisen. SQL staat in de opslagmodules, HTTP-routes in `app.ts`, procesconfiguratie in `server.ts`.

De oude losse demo en zijn webshopstub zijn verwijderd. Een bestaande Control Tower-database kan na het stoppen van de oude server met dezelfde tabellen worden gebruikt via `DATABASE_PATH`; bij een backup horen ook eventuele SQLite WAL-bestanden. De webshopdemo vervangt de bestaande webshop-service niet.

## Controles

```sh
npm run lint
npm run type-check
npm test
```

De backendtests gebruiken echte HTTP-verzoeken en SQLite-transacties: statusbehoud, orderontvangst, validatie, rechten, deduplicatie, rollback en herstart. De gateway heeft aanvullende proxytests. De CI voert voor Svelte uitsluitend lint op de storybestanden, typecheck en build uit. Er zijn voor deze story geen frontendtests of Playwright-dependencies.

Optioneel, met een gebouwde checkout van DHL PR #217:

```sh
npm run test:dhl -- /pad/naar/code/backend/dhl-service
```

Deze aanvullende integratieproef gebruikt tijdelijke databases voor tekort 20, bevestiging, deduplicatie en retry na uitval. De zelfstandige CI is niet afhankelijk van de ongereviewde DHL-branch.
