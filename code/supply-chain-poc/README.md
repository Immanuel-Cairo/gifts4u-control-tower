# Werkende verticale PoC: Webshop → Control Tower

Onderdeel van #191 / #180; ondersteunt een slice van #90, #91, #92, #94, #95, #96, #146, #148, #159 en #165. Deze stories zijn hiermee niet automatisch volledig af.

Twee HTTP-services en twee SQLite-databases tonen een geaccepteerde webshoporder in de Control Tower. De webshop slaat order en uitgaand event atomair op. De Control Tower bewaart event en projectie atomair, weigert inhoudelijke conflicten en dedupliceert retries. Onbevestigde uitwisseling blijft pending en wordt opnieuw geprobeerd.

## Starten

Vereist Node.js 24.x en `npm ci`; geen externe database nodig. Deze implementatie gebruikt de Node.js SQLite-API en `jsonwebtoken` voor bestaande beheerderssessies.

```sh
cd code/supply-chain-poc
npm ci
npm start
```

- Webshopformulier: http://127.0.0.1:4010
- Control Tower: http://127.0.0.1:4011
- Stoppen: Ctrl+C. De gegevens blijven bewaard in `.data/`.

De services luisteren op 127.0.0.1. De launcher maakt een servicesleutel in `.data/service-key` voor de bestaande webshop-eventverbinding. Sleutels en databases zijn genegeerd door Git. Het webshopformulier en de oorspronkelijke orderlees-API blijven lokale demo-interfaces; de nieuwe exceptionlees-API vereist een beheerderssessie. Er worden geen klantberichten verstuurd.

## Uitzonderingen ontvangen — R32-US-01 / #149

De bestaande Control Tower-implementatie ontvangt nu `exception.raised` van DHL of Printz via `POST /control-tower/partner-events`. Bericht en aparte exceptionprojectie worden samen opgeslagen. Een bekende order houdt exact zijn laatst bevestigde status, ETA en leverbelofte. Identieke herhaling geeft dezelfde ontvangst terug; gewijzigde inhoud bij dezelfde event-ID geeft 409. Een gekoppelde onbekende order geeft 404. Een capaciteitstekort zonder individuele orders wordt wel opgeslagen; er worden geen orders verzonnen.

Configureer bij het starten deze omgevingsvariabelen:

| Variabele | Gebruik |
| --- | --- |
| `DHL_SERVICE_TOKEN` | Unieke Bearer-servicesleutel van minstens 24 tekens, dezelfde waarde als `CONTROL_TOWER_TOKEN` bij DHL |
| `PRINTZ_SERVICE_TOKEN` | Eigen, andere Bearer-servicesleutel van minstens 24 tekens voor Printz; optioneel zolang Printz niet aangesloten is |
| `JWT_SECRET` | Dezelfde ondertekeningssleutel als de bestaande auth-service; vereist voor het exceptionoverzicht |

Bij DHL: `CONTROL_TOWER_PARTNER_EVENTS_URL=http://127.0.0.1:4011/control-tower/partner-events`. DHL en deze launcher moeten hiervoor op dezelfde host draaien. Tokens ontbreken standaard; ontbrekende configuratie geeft 503, geen automatische toegang.

De dashboardpagina gebruikt de bestaande `token`-sessiecookie. Meld aan via de bestaande applicatie met een geprovisioneerd account met rol `ADMIN`, een niet-verlopen HS256-token met `sub` en `exp`, en gebruik dezelfde hostnaam als bij het aanmelden (cookies voor `localhost` en `127.0.0.1` verschillen). API-clients kunnen de beheerders-JWT als Bearer-token meegeven. De launcher maakt geen beheerdersaccount of login-token aan. Partnercredentials geven geen leesrechten.

De frontend volgt het groen-paarse Control Tower-prototype, met verbonden keten, aparte uitzonderingen en bevestigde orders. Ontvangen is niet opgelost. Bij netwerkuitval blijven laatst geladen gegevens met een waarschuwing staan; bij verlopen toegang worden ze verwijderd. Besluitvorming, afhandeling en het ontvangen van reguliere partnerstatussen zijn afzonderlijk vervolgwerk. [Contract, scope en tests](../../products/fds/api/control-tower-exceptions.md).

## Demonstreren

1. Open het webshopformulier en gebruik de ingevulde fictieve gegevens.
2. Registreer een order. `synchronization: delivered` betekent dat de Control Tower de ontvangst heeft bevestigd; `pending` betekent dat de lokale order wel bestaat maar de uitwisseling nog onzeker is.
3. Open de Control Tower met de hierboven beschreven beheerderssessie: dezelfde order-ID, bevestigde status, bron, gebeurtenistijd en test-leverbelofte verschijnen. Adres en klantfoto worden niet doorgestuurd.
4. Klik nogmaals op registreren met dezelfde aanvraag-ID: dezelfde order komt terug, geen dubbele tijdlijnrij.
5. Wijzig de inhoud zonder nieuwe aanvraag-ID: een conflict wordt getoond. Kies ‘Nieuwe aanvraag-ID’ voor een werkelijk nieuwe testorder.
6. Stop en herstart: de orders blijven beschikbaar. De automatische outboxretry verwerkt pending berichten opnieuw.

De integratietests voeren daarnaast echte HTTP-uitval/herstel, verloren bevestiging en herstart met bestanden uit.

## API

| Route | Gedrag |
| --- | --- |
| POST :4010/webshop/orders | JSON-order + Idempotency-Key; 201 nieuw / 200 exact duplicaat |
| GET :4010/webshop/orders/{orderId} | Order-ID, event-ID en synchronisatiestatus |
| POST :4011/control-tower/events | Order Received + X-Service-Key; 201 nieuw / 200 duplicaat / 409 conflict |
| GET :4011/control-tower/orders | Persistente orderprojecties voor de demo-UI |
| POST :4011/control-tower/partner-events | DHL/Printz exception.raised + partner-Bearer-token; 201 nieuw / 200 duplicaat / 409 conflict |
| GET :4011/control-tower/exceptions?state=open | Aparte exceptionprojecties; vereist ADMIN-JWT via Bearer of token-cookie |
| GET /health | Lokale servicestatus; webshop bevat het aantal pending updates |

[Contracten](../../products/fds/api/README.md) en [voorbeeldorder](../../products/fds/api/webshop.md). De service accepteert maximaal 64 KiB JSON. SQL-waarden zijn geparametriseerd. Fouten bevatten geen stacktrace of credentials.

## Tests

```sh
npm run check
npm run lint
npm test
npx playwright install chromium
npm run test:browser
```

De tests gebruiken dynamische loopbackpoorten en tijdelijke databases; ze veranderen geen teamdatabases of externe services. Ze controleren observeerbaar API-gedrag, foutpaden, duurzame opslag en deduplicatie.

De optionele test met de echte DHL-service gebruikt een apart gebouwd checkout van PR #217 (of develop nadat die gemerged is): voer daar eerst `npm ci` en `npm run build` uit, en hier `npm run test:dhl -- <absoluut-pad-naar-dhl-service>`. De proef maakt tijdelijke databases, controleert tekort 20, bevestiging, dubbele registratie en uitval/herstart/herhaling. Deze aanvullende proef is lokaal uitgevoerd; de reguliere CI test het ontvangende contract en de echte Control Tower-HTTP-service met Playwright, zonder afhankelijkheid van een nog openstaande DHL-PR.

## Bewuste dekkingsgrenzen

- Voorraad is een **vaste teststub**: MUG-WHITE=100, TSHIRT-BLACK-M=200. Onbekende SKU geeft onbekende voorraad; te groot aantal geeft tekort. Aantallen worden niet gereserveerd of verminderd. Echte gelijktijdige voorraadreservering/compensatie is niet bewezen.
- De leverdatum en ontwerpversie zijn testinvoer, niet een berekende echte leverbelofte of geverifieerde ontwerpgoedkeuring.
- Order Received en exception.raised van DHL/Printz zijn aangesloten. Reguliere partnerstatussen, ETA-updates, beslissingen en het oplossen van uitzonderingen blijven vervolgwerk. De Printing-voorwaarde van #149 is in tests expliciet bestaande testdata; deze story bouwt geen Printing-eventontvanger.
- De UI geeft ontbrekende ETA als onbekend weer; een lege exceptionlijst betekent alleen dat geen open meldingen zijn ontvangen.
- De gedeelde servicesleutel vervangt geen productie-identiteiten, autorisatie, TLS, retentiebeleid of operationele monitoring.
- De outbox probeert pending berichten elke drie seconden opnieuw. Permanente 4xx-fouten blijven pending met `last_error` in de lokale database; productie vereist begrensde retries/escalatie.
- De bestaande gateway, Printz-service en Svelte-frontend blijven afzonderlijk. Dit is een uitvoerbare integratieproef, geen uitgerolde vervanging.

Er zijn geen wijzigingen aan release/master of deploymentinstellingen nodig om deze lokale proef uit te voeren. De ontwikkelroute blijft werkbranch → develop → release.
