# Hongkong Service

Zelfstandige basis voor de Hongkong/importservice. Gebouwd met Node.js 24, TypeScript en Express.

## Lokaal starten

Voer de commando's uit vanuit `code/backend/hongkong-service`:

```powershell
Copy-Item .env.example .env
npm ci
npm run dev
```

De healthcheck is beschikbaar op `http://localhost:4004/health`.

## Verificatie

```powershell
npm run lint
npm run build
npm test
```

Met een draaiende service:

```powershell
npm run test:api
```

## Afbakening

Dit is alleen de servicebasis: configuratie, HTTP-app, healthcheck, Docker, tests en CI. Er is nog geen import-API, database of importlogica; `/import/shipments` geeft daarom nog 404. De API-specificatie en user stories moeten de volgende stap bepalen.
