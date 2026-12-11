# R32-US-01 / #149 — Uitzonderingen apart van bevestigde status

De bestaande [Control Tower-implementatie](../../../code/backend/control-tower-service/README.md) ontvangt en toont uitzonderingen. Dit is de ontvangende kant voor de DHL-capaciteitstekorten uit #132 / PR #217. De PR voor #149 begint rechtstreeks op `origin/develop` en is zelfstandig testbaar; de DHL-commits zijn geen onderdeel van deze wijziging.

Ontwerpbronnen: [UC-CT-01](../use-cases/control-tower.md) H1–H5, [Control Tower API](control-tower.md) `PartnerEvent`/`ExceptionEvent`/`Ack`, [stroomcatalogus](flows.md) F18/F19 en het [groen-paarse frontendprototype](../../prototype/index.html). De UI toont de goederenketen als verbonden stadia en transporttrajecten. Een uitzondering en een ETA zijn geen bevestiging van een nieuwe orderstatus.

## Acceptatiecriterium

Gegeven order **1001** met bevestigde status **Printing**, wanneer Printz een printstoring registreert, dan blijft de volledige bestaande orderprojectie ongewijzigd en verschijnt een afzonderlijke open uitzondering. De backendtest vergelijkt de hele oorspronkelijke projectie. De Svelte-route toont de bevestigde status en de uitzondering afzonderlijk. De bestaande Printing-projectie is expliciete testdata: de normale Printing-eventontvanger hoort bij vervolgwerk voor het centrale orderoverzicht, niet bij deze story.

## Ontvangstcontract

`POST /control-tower/partner-events` vereist `Content-Type: application/json` en een brongebonden Bearer-servicesleutel. DHL en Printz gebruiken afzonderlijke, minimaal 24 tekens lange sleutels. De opgegeven `source` moet bij de sleutel passen. De bestaande webshoproute en zijn `X-Service-Key` blijven afzonderlijk.

```json
{
  "eventId": "8c680d66-3106-4000-8000-000000000001",
  "source": "printz",
  "type": "exception.raised",
  "aggregateType": "exception",
  "aggregateId": "8c680d66-3106-4000-8000-000000000001",
  "occurredAt": "2026-12-06T14:00:00Z",
  "data": {
    "exceptionId": "8c680d66-3106-4000-8000-000000000001",
    "cause": "Printmachine storing",
    "owner": "Printz-planner",
    "nextAction": "Herstel van de printer organiseren",
    "urgency": "high",
    "affectedOrderIds": ["1001"],
    "state": "open"
  }
}
```

201 nieuw / 200 exacte herhaling: `{ "id": "<eventId>", "duplicate": false|true }`. Deze bevestiging sluit aan op DHL PR #217. Alleen `exception.raised` en state `open` worden ondersteund. Geldige urgenties: low, medium, high. Oorzaak, eigenaar en vervolgactie zijn verplicht (maximaal 2000, 200 en 1000 tekens). Een bericht bevat maximaal 100 unieke order-ID's en 64 KiB JSON. Onbekende velden worden afgewezen.

Een gekoppelde order moet al bestaan; anders 404 en geen gedeeltelijke opslag. Capaciteitstekorten mogen `affectedOrderIds: []` gebruiken, omdat de DHL-dagplanning geen individuele orders kent. Datum en tellingen blijven in de ontvangen oorzaak staan; Control Tower leidt ze niet af uit tekst en verzint geen orderkoppelingen.

Fouten: 400 ongeldige JSON; 401 ontbrekende/ongeldige identiteit; 403 bron past niet bij identiteit; 404 onbekende gekoppelde order; 409 inhoudelijk conflict; 413 te groot; 415 verkeerd contenttype; 422 ongeldig/niet ondersteund event; 503 configuratie of opslag niet beschikbaar. Foutrespons: `{ error: { code, message } }`.

## Opslag, herhaling en toegang

Het oorspronkelijke event en de aparte exceptionprojectie worden binnen één SQLite-transactie vastgelegd. De unieke sleutel voor ontvangst is `(source, eventId)`, voor de uitzondering `(source, exceptionId)`. Canonieke JSON vergelijkt inhoud ongeacht objectveldvolgorde. Een veranderde payload bij hetzelfde event of een tweede registratie-event voor dezelfde uitzondering geeft 409. Een exacte retry geeft de eerdere ontvangst terug, ook na herstart. Een fout bij het schrijven van de projectie rolt de ontvangst terug. Een 201 wordt pas na commit verstuurd.

`GET /control-tower/orders` en `GET /control-tower/exceptions?state=open` vereisen beide ADMIN-toegang. De exceptionroute is de aanvullende leesoperatie voor deze verticale slice. Geeft `{ data: [...] }` met de exceptionvelden, bron, event-ID, gebeurtenistijd en ontvangsttijd. Alleen een geverifieerde bestaande ADMIN-sessie (HS256, `sub`, niet-verlopen `exp`) via Bearer of `token`-cookie krijgt toegang. Broncredentials geven geen leesrechten. Responses zijn `no-store`. Andere filters worden afgewezen.

De frontend staat in `code/frontend/svelte/src/routes/control-tower`. Svelte ontsnapt partnertekst automatisch; er wordt geen HTML uit events geïnjecteerd. De route gebruikt de bestaande API-helper en de API-gateway, toont ontbrekende ETA als onbekend en maakt geen automatische statusovergangen. Bij een API-fout of verlopen toegang worden geen lege resultaten als actuele feiten getoond; de foutmelding vervangt het overzicht. Met Vernieuwen wordt opnieuw geladen. De laatste ophaaltijd is zichtbaar. De verbonden keten blijft ook op mobiel behouden.

## Verificatie en resterende scope

- Backend: twaalf HTTP-/SQLite-tests voor story-acceptatie, orderontvangst, transacties/rollback, duurzame herstart, dubbele/gelijktijdige verzoeken, onbekende orders, schema en toegang.
- Gateway: twee HTTP-tests voor paden, headers, JSON-body en uitval.
- Frontend: Svelte-typecheck, ESLint/Prettier op de storybestanden en productiebuild. Op verzoek geen frontendtests voor deze story; de eerdere Playwright-tests zijn verwijderd.
- `npm run test:dhl -- <DHL-servicemap>` blijft beschikbaar als optionele aanvullende proef met de gebouwde DHL-service uit PR #217. De ontvanger-CI blijft onafhankelijk van die PR.

De backend staat in `code/backend/control-tower-service` (Express/TypeScript, poort 4005), met behoud van het bestaande SQLite-opslagschema. De oude losse demo is verwijderd. De frontend staat uitsluitend in de Svelte-app, met een link vanaf Home. De gateway en Docker Compose zijn aangesloten; dit is geen productie-uitrol. Nieuwe partnerstatussen, beslissingen, klantberichten, een loginpagina en het oplossen van uitzonderingen zijn niet geïmplementeerd. Het scherm gebruikt een bestaande ADMIN-sessie; er worden geen credentials of fictieve orders aangemaakt.
