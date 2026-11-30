# DHL service

Transportmicroservice voor de GIFTS-4-U demo. Clients bereiken de service via de API-gateway (`/dhl`); de service draait ook zelfstandig op poort 4003.

## Starten

```bash
cp .env.example .env
npm ci
npm run prisma:deploy
npm run prisma:seed
npm run dev
```

## Endpoints

| Methode | Pad | Omschrijving |
| --- | --- | --- |
| `GET` | `/health` | Livenesscheck |
| `GET` | `/dhl/shipments` | `{ data: [...], meta: { count } }` met zendingen |

De seed plaatst twee voorbeeldzendingen. Er zijn nog geen endpoints om vanuit de keten een zending aan te maken; deze route maakt de bestaande `Shipment`-projectie zichtbaar in de demo.

## Docker

`entrypoint.sh` past de committed migraties toe bij start. De optionele seed kan lokaal of in een taak vóór de demo worden uitgevoerd met `npm run prisma:seed`.
