# DHL-capaciteitstekort — R23-US-02 / #132

Bij bevestiging van een tekort van 20 zendingen ontstaat een duurzame capaciteitsexceptie met datum en aantal. De planner vult een eigenaar en vervolgactie in, zoals in de exceptionflow van het [prototype](../../prototype/index.html). De uitvoering sluit aan op [FR-DHL-03 en de DHL API](dhl.md), [de dagplanning](dhl-capacity.md), [stroom F19](flows.md) en het voorgestelde ExceptionEvent in het [Control Tower-contract](control-tower.md).

## API en consistentie

Alle routes vereisen de bestaande geverifieerde DHL-sessie. De actor komt uit JWT; datum en aantallen komen uit de opgeslagen planning, nooit uit meegestuurde tellingen.

- `POST /dhl/capacity/exceptions`: JSON `{ eventId, date, version, owner, nextAction }`. `eventId` is een UUID die de frontend ook bij herhalen na een onbekende uitkomst bewaart. `version` is de gelezen planningsversie. Eigenaar (maximaal 200 tekens) en vervolgactie (maximaal 1000 tekens) zijn verplicht.
- Succes: 201, of 200 bij een identieke herhaling; `{ data: { exceptionId, date, planVersion, planned, available, shortage, owner, nextAction, createdAt, syncStatus }, duplicate }`.
- `GET /dhl/capacity/exceptions?date=YYYY-MM-DD`: `{ data: [...] }`, met de oorspronkelijke momentopnames voor die datum.
- `POST /dhl/capacity/exceptions/{id}/retry`: probeert hetzelfde bewaarde bericht opnieuw, geeft `{ data: ... }`. Een bevestigde melding wordt niet opnieuw verzonden.
- Een verouderde versie, ontbrekend tekort of conflicterende herhaling geeft 409. Geen planning/onbekende melding: 404. Ongeldige invoer: 422; ongeldige querydatum: 400; ontbrekende toegang: 401/403; opslagstoring: 503.

Er geldt één melding per datum/planningsversie. Herhaling met hetzelfde ID of dezelfde datum/versie én dezelfde inhoud levert dezelfde melding op. De database bewaart tellingen, eigenaar, actie, actor en het uitgaande bericht samen in één transactie. Een latere planningswijziging herschrijft de melding niet. In het scherm staan actuele capaciteit en historische meldingen daarom afzonderlijk. Een gewijzigde planning met een nieuw tekort kan een nieuwe melding opleveren.

## Control Tower-overdracht en huidige grens

Het bewaarde bericht volgt het voorgestelde partner-eventcontract: `source: dhl`, `type: exception.raised`, `aggregateType: exception`, stabiele `eventId`/`aggregateId`, en `occurredAt`. `data` bevat `exceptionId`, `cause`, `owner`, `nextAction`, `urgency: high`, `affectedOrderIds: []` en `state: open`. De oorzaak benoemt datum, geplande aantallen, beschikbare plekken en tekort. De dagplanning kent geen individuele orders; er worden geen order-ID's verzonnen.

Stel `CONTROL_TOWER_PARTNER_EVENTS_URL` en `CONTROL_TOWER_TOKEN` in om het bericht via HTTP met een Bearer-token te versturen. De service probeert na vastleggen, bij starten en iedere 30 seconden maximaal 25 openstaande meldingen. Een verzoek heeft een timeout van 3 seconden, zodat de lokale respons binnen de gatewaytimeout van 5 seconden kan terugkomen. Hetzelfde bericht en ID worden bij iedere poging hergebruikt; de ontvanger moet op event-ID dedupliceren.

Alleen een succesvolle HTTP-respons met `{ id: <eventId>, duplicate: <boolean> }` bevestigt ontvangst. Zonder configuratie, bij netwerkfouten of bij een afwijkende bevestiging blijft de melding duurzaam `PENDING`; de frontend zegt “wacht op bevestiging”. Een geldige bevestiging maakt haar `CONFIRMED`. Dit betekent ontvangen, niet opgelost.

**Integratiegrens:** de ontvangende `/control-tower/partner-events`-route staat in PR #218, in `code/backend/control-tower-service`; de frontend staat daar in de bestaande Svelte-app. De daadwerkelijke services zijn lokaal samen gecontroleerd op tekort 20, passende ontvangstbevestiging, deduplicatie en retry na uitval/herstart. Beide PR's moeten nog worden samengevoegd. Zonder ingestelde ontvanger of geldige bevestiging blijft de melding duurzaam in afwachting. Er wordt geen fictieve ontvangst of opgelost-status getoond; er is geen productie-uitrol of externe DHL-provider getest.

## Verificatie en afhankelijkheid

De backendtests gebruiken echte gemigreerde SQLite-databases en een lokale HTTP-ontvanger. Ze dekken de momentopname, versiecontrole, idempotentie, atomische opslag, afwijkende bevestiging en herstart. De echte Control Tower-koppeling kan aanvullend met het integratiescript uit PR #218 worden gecontroleerd.

Frontend: de bestaande Svelte-app wordt gecontroleerd met lint, typecheck en build. Voor deze DHL-stories zijn geen frontendtests of Playwright opgenomen; backend- en gatewaytests blijven behouden.

Deze branch bevat de gedeelde commits van PR #215 en #216 omdat de dagplanning nodig is. Review en mergevolgorde: #215, #216, deze story. De eigen wijziging is afzonderlijk te beoordelen vanaf `feature/R23-US-01-dhl-capaciteit`.
