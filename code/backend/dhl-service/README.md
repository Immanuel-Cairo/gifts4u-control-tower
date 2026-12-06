# DHL Service

Zelfstandige servicebasis voor DHL/Transport in GIFTS4U, gebouwd met Node.js 24, TypeScript, Express en Prisma 7/SQLite. Hoort bij [issue #207](https://github.com/Immanuel-Cairo/gifts4u-control-tower/issues/207).

## Lokaal starten

Voer de commando's uit vanuit `code/backend/dhl-service` met Node.js 24 en npm:

```bash
cp .env.example .env
npm ci
npm run prisma:deploy
npm run dev
```

Gebruik in PowerShell `Copy-Item .env.example .env` voor de eerste stap. De standaardconfiguratie werkt ook zonder `.env`. `npm ci` genereert de Prisma-client; `prisma:deploy` maakt zo nodig een leeg databasebestand aan en past de gecommitteerde migraties toe. Een bestaand bestand blijft behouden. Gebruik `npm run prisma:migrate -- --name <naam>` uitsluitend bij het ontwikkelen van een nieuwe migratie.

| Variabele | Standaard | Betekenis |
| --- | --- | --- |
| `PORT` | `4003` | TCP-poort, geheel getal tussen 1 en 65535 |
| `DATABASE_URL` | `file:./data/database.sqlite` | Eigen SQLite-database; relatief aan de servicemap |
| `NODE_ENV` | Niet ingesteld | Zet op `production` bij productiebuilds |

Het migratiescript maakt de bovenliggende map zo nodig aan. Gebruik `file:./relatief/pad.sqlite` of `file:/absoluut/pad.sqlite` (Windows: `file:C:/pad/database.sqlite`). CLI en runtime gebruiken hetzelfde absolute pad. `.env`, databases, dependencies en gegenereerde code worden niet gecommit.

## API en afbakening

`GET http://localhost:4003/health` geeft HTTP 200:

```json
{"status":"ok","service":"dhl-service"}
```

Dit is een livenesscheck van het HTTP-proces, geen controle op beschikbare migraties of bereikbaarheid van ketenpartners. De app kan voor tests worden geïmporteerd zonder een poort te openen; `src/server.ts` verzorgt configuratie, databaseverbinding en het afsluiten van de service.

Story [R21-US-01 / #127](https://github.com/Immanuel-Cairo/gifts4u-control-tower/issues/127) voegt een lees-API en het Svelte-scherm `/dhl` toe. Via de gateway zijn `GET /dhl/shipments?orderId=1001` en `GET /dhl/shipments/{shipmentId}` beschikbaar. De lijst vereist één exact ordernummer (maximaal 200 tekens); een onbekende order geeft een lege lijst. Het detail geeft 404 voor een onbekende zending en 400 voor een ongeldige UUID. Zie de [contractuitwerking](../../../products/fds/api/dhl.md#leesfunctionaliteit-r21-us-01--127).

Beide routes vereisen een door de auth-service ondertekende, niet-verlopen HS256-token met `sub`, `exp` en rol `DHL`. Stel `JWT_SECRET` gelijk aan de auth-service in; zonder secret geeft de API 503 en blijft `/health` beschikbaar. Een ontbrekende/ongeldige sessie geeft 401, een andere rol 403. De rol komt uitsluitend uit de geverifieerde token. Een beheerder moet het DHL-account in de bestaande auth-service provisioneren; publieke registratie geeft geen DHL-rechten. Er is in deze story geen nieuw login- of accountbeheerscherm gebouwd.

Het scherm gebruikt de bestaande `token`-sessiecookie en haalt de zendingen server-side via de gateway op. Stel bij de frontend `GATEWAY_SERVICE_API_URL` in en bij de gateway `DHL_SERVICE_URL` (standaard `http://localhost:4003`). Het toont bestemming, fase en ETA als schatting in Nederlandse tijd, inclusief lege resultaten en toegangs-/verbindingsfouten. Ontbrekende ETA blijft onbekend. API- en paginaresponses mogen niet worden gecachet.

Er is nog geen schrijf-API voor zendingen, automatische seed of echte externe DHL-integratie. De leesfunctie gebruikt bestaande zendingen in de eigen database. Ophaling en aflevering blijven afzonderlijk werk en vereisen bewijs voordat statuswijzigingen worden aangeboden.

## Database

Capaciteitstekorten kunnen als uitzondering worden vastgelegd en opnieuw verstuurd via `/dhl/capacity/exceptions`. Zie [R23-US-02](../../../products/fds/api/dhl-capacity-exceptions.md) voor de duurzame momentopname, idempotentie en overdracht. Configureer `CONTROL_TOWER_PARTNER_EVENTS_URL` en `CONTROL_TOWER_TOKEN` voor verzending. De huidige Control Tower-PoC biedt die ontvanger nog niet; zonder geldige ontvangstbevestiging blijft de melding zichtbaar in afwachting. Dit is geen bevestiging van oplossing.

Dagplanning is beschikbaar via `/dhl/capacity?date=YYYY-MM-DD` (GET/PUT) en het scherm `/dhl/capaciteit`. Zie [R23-US-01](../../../products/fds/api/dhl-capacity.md) voor de aanvullende invoeroperatie, versiecontrole en acceptatiecriteria. Voer na bijwerken `npm run prisma:deploy` uit. Dagtotalen zijn expliciete planning; er wordt geen afhaaldatum afgeleid uit de ETA.

`Shipment` bevat een eigen UUID, orderreferentie, ontvanger en afleveradres, vervoersfase, optionele geschatte leverdatum en aanmaak-/wijzigingstijdstippen. Een zending begint in `PENDING_PICKUP`; `IN_TRANSIT` en `DELIVERED` zijn gereserveerd voor de latere transportflow. Een schatting verandert de fase niet. Er worden geen klantfoto's of ontwerpen opgeslagen. De orderreferentie is een externe verwijzing, geen foreign key naar de database van een andere service.

Er is geen automatische seed of reset. De eerste migratie maakt de lege tabel en een index op de orderreferentie. De leesprojectie vertaalt `id`, `orderReference`, `phase` en `estimatedDeliveryAt` naar `shipmentId`, `orderId`, `status` en `eta`. `PENDING_PICKUP` wordt `Planned`: dit is geen bewijs van Printz-verzendklaarheid. Het bestaande samengestelde adres blijft intact; ontbrekende trajectgegevens worden niet verzonnen.

## Verificatie

```bash
npm run lint
npm run build
npm test
```

De tests controleren de echte HTTP-healthcheck, onbekende routes, poortvalidatie en het toepassen van de gecommitteerde migraties op een tijdelijke SQLite-database. De database-integratietest slaat een zending op, verbreekt de verbinding, voert de migraties opnieuw uit en controleert of de zending behouden blijft. Tijdelijke testdata staat buiten de applicatiedatabase en wordt na de test verwijderd.

Met een draaiende service:

```bash
npm run test:api
```

De smoketest gebruikt standaard `http://localhost:4003`. Zet `BASE_URL` op een andere URL indien nodig. Voor de gecompileerde service: `npm run build` gevolgd door `npm start`.

De bestaande GitHub Actions-matrix bouwt en test ook `dhl-service`; deze CI-job bouwt geen Docker-images.

## Docker

Vanuit `code/backend`:

```bash
docker compose up --build -d dhl-service
```

Of vanuit de servicemap:

```bash
docker build -t gifts4u-dhl-service .
docker run --name gifts4u-dhl -p 4003:4003 -v gifts4u-dhl-data:/data gifts4u-dhl-service
```

Het image draait als de gebruiker `node`, voert bij iedere start `prisma migrate deploy` uit en start daarna de server. Prisma is bewust een runtime-dependency voor deze migratiestap. Een Docker-healthcheck controleert de HTTP-service. Het volume bewaart de database bij containerherstarts en vervanging van de container. Gebruik bij een eigen bind mount een map waarop de containergebruiker (UID 1000) kan schrijven.

`.env` wordt niet in het image opgenomen. Docker gebruikt standaard `DATABASE_URL=file:/data/database.sqlite`, `PORT=4003` en `NODE_ENV=production`; pas deze aan via `docker run -e` of Compose.
