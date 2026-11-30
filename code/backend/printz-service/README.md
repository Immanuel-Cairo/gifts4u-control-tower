# Printz service

Minimal REST API voor printopdrachten in de GIFTS-4-U demo. Gebouwd op Node.js 24, Express, Prisma 7, TypeScript en SQLite.

> Clients bereiken de service via [api-gateway-service](../api-gateway-service), die `/printz` hierheen proxyt. De service draait ook zelfstandig op poort 4000.

## Quick start

```bash
cp .env.example .env
npm install
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Endpoints

| Methode | Pad | Omschrijving |
| --- | --- | --- |
| `GET` | `/health` | Healthcheck van de service |
| `GET` | `/printz/` | `{ data: [...], meta: { count } }` met printjobs |
| `GET` | `/printz/health` | Healthcheck met aantal printjobs |

## Docker

`.env` zit niet in het image; geef omgevingsvariabelen door bij `docker run`:

```bash
docker build -t printz-service .
docker run -p 4000:4000 \
  -e DATABASE_URL=file:/data/database.sqlite \
  -e SEED_DATABASE=true \
  -v $(pwd)/data:/data \
  printz-service
```

`entrypoint.sh` past migraties automatisch toe. Met `SEED_DATABASE=true` vult de seed drie voorbeeldjobs; zonder die variabele blijft bestaande data staan.
