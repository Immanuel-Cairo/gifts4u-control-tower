# Control Tower service

GIFTS-4-U Control Tower: ontvangt bevestigde ketenevents en projecteert ze naar een leesmodel voor het dashboard. Deze eerste slice accepteert alleen `order.received` van de webshop.

> Onderdeel van de lokale demo; werkbranch → develop → release. Zie `docs/demo-runbook.md` voor de volledige startvolgorde.

## Endpoints

| Methode | Pad | Auth | Omschrijving |
| --- | --- | --- | --- |
| `GET` | `/health` | — | Livenesscheck |
| `POST` | `/control-tower/events` | `X-Service-Key` | `order.received` opslaan en projecteren |
| `GET` | `/control-tower/orders` | — | `{ data: [...], meta: { count } }` |
| `GET` | `/control-tower/orders/:orderId` | — | Eén orderprojectie |

**Antwoorden op `POST /events`**

- `201` — nieuwe order; event en orderview zijn atomair opgeslagen.
- `200` — exacte retry (`duplicate: true`); niets gewijzigd.
- `409` — zelfde event-ID met andere inhoud, of een tweede init-event voor dezelfde order.
- `401` / `422` — ontbrekende sleutel / ongeldige payload.

Adresgegevens en ontwerpbestanden worden **niet** naar de Control Tower gestuurd; het topicmodel bevat alleen `customerType`, regels, ontwerpversie en beloofde leverdatum.

## Lokaal starten

Vereist Node.js 24.

```bash
cp .env.example .env
npm ci
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

De service luistert op `http://localhost:4004`. `npm run prisma:seed` is idempotent en voegt drie demo-orders toe, waarvan één met een open uitzondering.

## Tests

```bash
npm run lint
npm run build
npm test
```

De tests gebruiken in-memory stores, dus ze hebben geen database of netwerk nodig.

## Bekende beperkingen

Dit is een demo-slice, geen productie-implementatie:

- Eén init-event per order; latere statusupdates, ETA's en uitzonderingen worden nog niet via de API ontvangen (de enige uitzondering in de demo komt uit de seed).
- De `X-Service-Key` is een lokale demo-sleutel, geen brongebonden service-identiteit.
- Voorraad, reserveringen en leverbelofteberekening leven niet in deze service.
