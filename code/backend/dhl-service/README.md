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

Voor #241 haalt de Svelte-pagina `/dhl` via de gateway `GET /dhl/shipments` op. De service synchroniseert geaccepteerde Printz-regels (PRINTZ_SERVICE_URL, standaard http://localhost:4000) en importpartijen (HONGKONG_SERVICE_URL, standaard http://localhost:4006). Start Hongkong op 4006 naast het magazijn op 4004. Stel in Svelte ook HONGKONG_SERVICE_API_URL in op http://localhost:4006. De gateway gebruikt DHL_SERVICE_URL (standaard http://localhost:4003).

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
