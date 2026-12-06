# R32-US-01 / #149 — Uitzonderingen apart van bevestigde status

De bestaande [Control Tower-implementatie](../../../code/supply-chain-poc/README.md) ontvangt en toont uitzonderingen. Dit is de ontvangende kant voor de DHL-capaciteitstekorten uit #132 / PR #217. De PR voor #149 begint rechtstreeks op `origin/develop` en is zelfstandig testbaar; de DHL-commits zijn geen onderdeel van deze wijziging.

Ontwerpbronnen: [UC-CT-01](../use-cases/control-tower.md) H1–H5, [Control Tower API](control-tower.md) `PartnerEvent`/`ExceptionEvent`/`Ack`, [stroomcatalogus](flows.md) F18/F19 en het [groen-paarse frontendprototype](../../prototype/index.html). De UI toont de goederenketen als verbonden stadia en transporttrajecten. Een uitzondering en een ETA zijn geen bevestiging van een nieuwe orderstatus.

## Acceptatiecriterium

Gegeven order **1001** met bevestigde status **Printing**, wanneer Printz een printstoring registreert, dan blijft de volledige bestaande orderprojectie ongewijzigd en verschijnt een afzonderlijke open uitzondering. De API-test vergelijkt de hele oorspronkelijke projectie; de browsertest controleert beide zichtbaar in hetzelfde scherm. De bestaande Printing-projectie is expliciete testdata: de normale Printing-eventontvanger hoort bij vervolgwerk voor het centrale orderoverzicht, niet bij deze story.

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

`GET /control-tower/exceptions?state=open` is de aanvullende leesoperatie voor deze verticale slice. Geeft `{ data: [...] }` met de exceptionvelden, bron, event-ID, gebeurtenistijd en ontvangsttijd. Alleen een geverifieerde bestaande ADMIN-sessie (HS256, `sub`, niet-verlopen `exp`) via Bearer of `token`-cookie krijgt toegang. Broncredentials geven geen leesrechten. Responses zijn `no-store`. Andere filters worden afgewezen.

De frontend vervangt partnertekst alleen via `textContent`, toont ontbrekende ETA als onbekend en maakt geen automatische statusovergangen. Bij een netwerkfout blijven eerdere feiten met een verouderingsmelding staan; 401/403 verwijdert geladen gegevens. Automatische verversing sluit geopende details niet wanneer de inhoud gelijk blijft.

## Verificatie en resterende scope

- 25 HTTP-/SQLite-integratietests: bestaande webshopflow, story-acceptatie, echte transacties/rollback, duurzame herstart, dubbele/gelijktijdige verzoeken, onbekende orders, schema en toegang.
- Vier Playwright-tests tegen de echte Control Tower-server: Printing plus uitzondering, mobiele DHL-capaciteitsmelding met keten, verlopen toegang/HTML-injectie en gegevensbehoud bij uitval. Screenshots op desktop en mobiel gecontroleerd.
- `npm run test:dhl -- <DHL-servicemap>` test de daadwerkelijk gebouwde DHL-service uit PR #217 met tijdelijke gemigreerde databases: 120−100=20, ontvangstbevestiging, deduplicatie en retry na uitval/herstart. Deze aanvullende proef is lokaal geslaagd; de CI-test van de ontvanger blijft onafhankelijk van die nog openstaande PR.

De bestaande Control Tower-code staat in `code/supply-chain-poc`; deze wijziging maakt er geen nieuwe productie-uitrol of Svelte-route van. De oorspronkelijke orderdemo-API blijft lokaal en afzonderlijk van de beveiligde nieuwe exceptionlees-API. Nieuwe partnerstatussen, beslissingen, klantberichten en het oplossen van uitzonderingen zijn niet geïmplementeerd. Productie-integratie met gateway, beheerderlogin en deployment blijft vervolgwerk. De gekoppelde DHL- en Control Tower-processen werken lokaal daadwerkelijk samen; er is geen externe DHL-provider gebruikt.
