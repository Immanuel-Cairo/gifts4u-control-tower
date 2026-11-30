# GIFTS-4-U Control Tower demo frontend

Minimale SvelteKit-pagina die de lokale demo zichtbaar maakt. De browser praat alleen met deze Svelte-app; de server van de app praat via de API-gateway met webshop, Control Tower, Printz en DHL.

## Starten

```bash
cp .env.example .env
npm install
npm run dev
```

Open daarna `http://localhost:5173`. Zet `GATEWAY_SERVICE_API_URL` in `.env` als de gateway ergens anders draait (standaard `http://localhost:3000`).

## Wat de pagina doet

1. `POST /webshop/orders` via de gateway met een formulier (SKU, aantal, klanttype, ontwerpversie, beloofde datum).
2. De webshop publiceert `order.received`; de Control Tower projecteert de order.
3. De pagina toont `GET /control-tower/orders`, `GET /printz/` en `GET /dhl/shipments`.

Als een service niet draait, blijft de pagina werken en toont ze per onderdeel een melding. Zie `docs/demo-runbook.md` voor de volledige startvolgorde.
