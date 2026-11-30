# Demo-runbook — Control Tower MVP (2026-12-01)

Deze runbook hoort bij de minimale demo op `feature/control-tower-service`. De PR naar `develop` staat open en wordt morgenochtend gemerged; daarna komt de release-branch. De demo zelf werkt dus al op deze branch.

## 1. Wat je laat zien

**Keten in 3 stappen:**

1. Formulier in de Svelte-pagina → `POST /webshop/orders` via de gateway.
2. Webshop slaapt de order op en publiceert `order.received` naar de Control Tower.
3. Control Tower projecteert de order; de pagina toont hem direct bij `GET /control-tower/orders`.

Daarnaast toont dezelfde pagina bestaande data uit Printz en DHL. Daarmee zijn alle vier services via één gateway zichtbaar.

## 2. Starten (aanbevolen: Docker voor backend)

Vereisten: Docker Desktop en Node.js 24.

```powershell
cd code/backend
docker compose up --build -d
```

Wacht tot alle containers up zijn (ca. 1–2 minuten bij eerste build). Controleer de bekabeling:

```powershell
Invoke-RestMethod http://localhost:3000/health | ConvertTo-Json -Depth 5
```

Je ziet `status: ok` en de vijf upstreams (`webshopService`, `controlTowerService`, `printzService`, `dhlService`, `authService`).

Start daarna de frontend:

```powershell
cd code/frontend/svelte
npm install
npm run dev
```

Open **http://localhost:5173**. De frontend gebruikt standaard `http://localhost:3000` als gateway-URL; dat staat in `.env.example` als `GATEWAY_SERVICE_API_URL`.

## 3. Klikscript voor de demo (≈3 minuten)

1. Open http://localhost:5173.
2. Laat het paneel **Control Tower** zien: drie voorbeeldorders, waarvan één met een open Printz-uitzondering.
3. Laat kort de panelen **Printz** (3 jobs) en **DHL** (2 zendingen) zien.
4. Vul in **Nieuwe demo-order** bijvoorbeeld in:
   - Klanttype: `B2B`
   - SKU: `MUG-WHITE`
   - Aantal: `12`
   - Ontwerpversie: `design-demo-v1`
   - Beloofde leverdatum: `2099-12-24`
5. Klik op **Order plaatsen**.
6. Ververs desnoods de pagina. De nieuwe order verschijnt bovenaan in **Control Tower** met status `Order Received` en bron `webshop`.

Alternatief zonder klikken (PowerShell):

```powershell
$body = @{
  customerType = 'B2B'
  lines = @(@{ sku = 'MUG-WHITE'; quantity = 12 })
  designVersion = 'design-demo-v1'
  promisedDeliveryDate = '2099-12-24'
} | ConvertTo-Json -Depth 5 -Compress

Invoke-RestMethod -Method Post -Uri http://localhost:3000/webshop/orders `
  -ContentType 'application/json' -Body $body | ConvertTo-Json
Invoke-RestMethod http://localhost:3000/control-tower/orders | ConvertTo-Json -Depth 6
```

## 4. Handige URLs

| URL | Wat het toont |
| --- | --- |
| `http://localhost:5173` | Demo-dashboard |
| `http://localhost:3000/health` | Gateway + alle upstream-URL's |
| `http://localhost:3000/control-tower/orders` | Orderprojecties |
| `http://localhost:3000/webshop/orders` | Webshoporders |
| `http://localhost:3000/printz/` | Printjobs |
| `http://localhost:3000/dhl/shipments` | Zendingen |
| `http://localhost:4004/health` | Control Tower direct |

## 5. Stoppen

```powershell
cd code/backend
docker compose down
```

In de Svelte-terminal: `Ctrl+C`.

## 6. Als iets niet werkt

- **“service niet bereikbaar via de gateway”** in een paneel: controleer `docker compose ps` en `http://localhost:3000/health`. De pagina blijft werken; elk paneel faalt onafhankelijk.
- **Order geplaatst maar niet in Control Tower:** bekijk de webshop-logs (`docker compose logs webshop-service`). Bij een mislukte overdracht geeft de API `synchronization: "pending"` terug; de frontend toont dat expliciet.
- **Poort 4000/4002/4003/4004 al in gebruik:** eerdere lokale services draaien nog. Stop die of pas de host-poorten in `code/backend/docker-compose.yml` aan.
- **Frontend build faalt door env:** `cp .env.example .env` in `code/frontend/svelte`; zonder `.env` gebruikt de app automatisch `http://localhost:3000`.

## 7. Bewust buiten scope

Dit is een demo-slice, geen productie:

- Geen echte voorraadreservering, leverbelofteberekening of ETA-updates.
- Geen echte Printz/DHL-koppeling; die services tonen voorbeelddata.
- Eén init-event per order; latere statussen en uitzonderingen komen alleen uit de seed.
- `X-Service-Key` is een lokale demo-sleutel, geen service-identiteit.
- De FDS-documenten blijven **concept voor review**.

Traceerbaarheid: issue #180 (ontwikkelroute), #146–#179 (user stories/projectie). Er zijn voor deze demo geen nieuwe user stories aangemaakt.
