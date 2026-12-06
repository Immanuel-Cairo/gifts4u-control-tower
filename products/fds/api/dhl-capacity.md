# DHL-capaciteitsplanning — R23-US-01 / #131

Deze verticale slice werkt FR-DHL-03 uit: geplande vervoersvraag, beschikbare capaciteit en tekort per datum. De [DHL API-specificatie](dhl.md) bevat `GET /dhl/capacity?date`; het [prototype](../../prototype/index.html) heeft een formulier voor geplande pakketten en beschikbare plekken. Het scherm `/dhl/capaciteit` volgt die indeling in de gedeelde DHL-huisstijl met steeds zichtbare keten.

## Contract en opslag

- `GET /dhl/capacity?date=2026-12-24`: `{ date, planned, available, shortage, version, updatedAt }`. `shortage = max(0, planned - available)`. Een ontbrekende planning geeft 404, geen verzonnen nulcapaciteit.
- `PUT /dhl/capacity?date=2026-12-24`: `{ planned: 120, available: 100, version: 0 }`. Aanvullende beheeroperatie om de cijfers uit het prototype duurzaam vast te leggen. `version: 0` maakt een planning (201); wijzigen gebruikt de laatst gelezen versie (200). Bij een verouderde versie of gelijktijdige aanmaak: 409, herladen en opnieuw beoordelen.
- Beide routes vereisen dezelfde geverifieerde DHL-identiteit als het zendingenoverzicht. De actor komt uit JWT, niet uit de body. De service bewaart laatste actor, wijzigingstijd en versie in `capacity_plans`.
- Datum is een echte kalenderdatum in `YYYY-MM-DD`; aantallen zijn gehele getallen tussen 0 en 1.000.000. Nul is geldig, ontbrekend is onbekend. Geen negatieve tekorten. Ongeldige invoer: 400/422; onjuist contenttype: 415; body >64 KiB: 413; opslag niet beschikbaar: 503. Fouten gebruiken de bestaande `{ error: { code, message } }`-envelop.

De planners beheren hier expliciete dagtotalen, net als in het prototype. De huidige Shipment-opslag heeft geen afhaaldatum; daarom wordt de vervoersvraag **niet** uit de ETA afgeleid. Deze story registreert nog geen uitzondering of Control Tower-bericht: dat is de afzonderlijke story #132. Opslaan verandert geen zendingstatus, ETA of leverbelofte.

## Acceptatie en verificatie

120 geplande zendingen en 100 plekken op 2026-12-24 leveren na opslaan en opnieuw opvragen een tekort van 20 op. Een andere datum heeft een eigen planning. Tests controleren de echte gemigreerde SQLite-opslag, berekening, nul/onbekend, ongeldige datums/aantallen, sessies en gelijktijdige wijzigingen. Browsertests controleren invoer, resultaat en ketenweergave; hun upstream is expliciet een testfixture.

Afhankelijkheid: PR #215 levert de beveiligde DHL-leesbasis, gatewayroute en gedeelde frontend-layout. De storybranch begint bij `develop` en neemt die nog openstaande prerequisite als gedeelde commits mee; review en merge eerst #215, daarna deze slice.
