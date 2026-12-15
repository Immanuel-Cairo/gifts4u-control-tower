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

## Overdrachten (#252)

De webshop zet per regel een ontwerp klaar bij Printz en vraagt het magazijn om verzending. Het magazijn boekt de voorraad en de uitgaande opdracht samen. Hongkong meldt importregels apart. Printz meldt de klantzending bij verzendklaar. Deze services gebruiken DHL_SERVICE_URL (standaard http://localhost:4003) en sturen geen ontwerp mee.

DHL bevestigt aflevering via de interne route POST `/internal/receipts` van Printz of het magazijn. Printz activeert het ontwerp en het magazijn boekt een bekende SKU eenmaal bij. Een latere statuscorrectie draait een uitgevoerde voorraadboeking of gestarte productie niet terug. Onbekende SKU’s blijven in afwachting van bevestiging. Gebruik interne routes alleen binnen het vertrouwde demonetwerk. Stel HANDOVER_TOKEN op alle vier services gelijk in om de interne POST-routes met een bearer-token af te schermen. Zonder deze variabele is de lokale demo zonder serviceauthenticatie toegankelijk.

Het magazijn herhaalt onverzonden opdrachten na 15 seconden. DHL probeert openstaande bevestigingen na 30 seconden opnieuw en controleert ook Printz en Hongkong op gemiste meldingen. Stel PRINTZ_SERVICE_URL, WAREHOUSE_SERVICE_URL en HONGKONG_SERVICE_URL in bij afwijkende poorten (standaard 4000, 4004 en 4006). Svelte gebruikt GATEWAY_SERVICE_API_URL en HONGKONG_SERVICE_API_URL.

Gebruik voor de ketentest lege SQLite-databases met de migraties uit deze branch. Bestaande Printz- en magazijndatabases uit `prisma db push` hebben geen migratiehistorie en vereisen eerst een baseline. De ketentest maakt eigen tijdelijke databases.

De combinatie order, regel en traject is uniek. Het lokale JJD-nummer is een simulatie en werkt niet bij de echte vervoerder. POST `/dhl/shipments/:id/status` accepteert status, version en changedBy. De naam is een zelf opgegeven registratie zonder identiteitscontrole. De laatste bevestigde stap blijft bij FAILED bewaard. De medewerker kan elke status rechtstreeks kiezen, ook om een eerdere invoer te corrigeren. Het opnieuw bevestigen van de laatste stap heft een fout op. De volledige historie blijft zichtbaar.

## Database

`Shipment` bevat een eigen UUID, orderreferentie, ontvanger en afleveradres, vervoersfase, optionele geschatte leverdatum en aanmaak-/wijzigingstijdstippen. Een zending begint in `PENDING_PICKUP`; `IN_TRANSIT` en `DELIVERED` zijn gereserveerd voor de latere transportflow. Een schatting verandert de fase niet. Er worden geen klantfoto's of ontwerpen opgeslagen. De orderreferentie is een externe verwijzing, geen foreign key naar de database van een andere service.

Er is geen automatische seed of reset. De eerste migratie maakt de lege tabel en een index op de orderreferentie. De interne modelnamen zijn nog geen publiek API-contract; stem de functionele endpoints af op #185 en #190 bij implementatie.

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
