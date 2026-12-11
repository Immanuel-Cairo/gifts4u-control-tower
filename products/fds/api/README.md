# API-contracten en berichten

Concept voor review · #190 / #180. [Stroomcatalogus](flows.md) verbindt DFD-F-ID's met contracten. [Logisch datamodel](../erd/README.md) beschrijft de eigenaars en relaties. Endpointnamen zijn ontwerpkeuzes, geen bestaande partnerafspraken.

| Organisatie | Contract | Status |
| --- | --- | --- |
| Webshop | [API-specificatie](webshop.md) | POST /webshop/orders en GET /webshop/orders/{orderId} in lokale PoC; overige routes ontwerp |
| Import | [API-specificatie](import.md) | `POST /import/shipments` en `GET /import/shipments` werken lokaal voor R06-US-01; detail- en eventroutes blijven ontwerp |
| Magazijn | [API-specificatie](warehouse.md) | Ontwerp; PoC gebruikt vaste voorraadstub |
| Printz | [API-specificatie v1 (referentie)](printz.md) | Vijf routes conform aangeleverde referentie; volledige uitvoering nog ontwerp |
| DHL | [API-specificatie](dhl.md) | Ontwerp; geen echte DHL-verbinding |
| Control Tower | [API-specificatie](control-tower.md) | POST /control-tower/events en GET /control-tower/orders in lokale PoC; overige routes ontwerp |

Elke specificatie is één draw.io-blad (met PNG-export) in de stijl van de Printz-referentie: algemeen, endpoints met F-nummers en status (PoC of ontwerp), gedragsregels, berichtdefinities, foutafhandeling en een JSON-voorbeeld. Er zijn geen afzonderlijke JSON-contractbestanden; de draw.io-specificatie is leidend. Er zijn geen echte externe serveradressen of credentials opgenomen.

## Uitgevoerde slice

Een order gaat met `Idempotency-Key` naar de Webshop. Order en Order Received-event worden samen opgeslagen. De webshop verstuurt het event met `X-Service-Key` naar de Control Tower, die bron, schema en identiteit controleert. Na succesvolle ontvangst wordt de uitgaande update delivered. Bij timeout/uitval blijft hij pending en wordt hij met dezelfde inhoud opnieuw aangeboden.

De Control Tower slaat ontvangen event en orderprojectie atomair op. Exact dezelfde eventinhoud geeft 200 en duplicate=true; nieuwe ontvangst geeft 201; een bestaande sleutel met gewijzigde inhoud geeft 409. De projectie bevat geen adres of klantfoto. Bron en gebeurtenistijd zijn zichtbaar; ETA is onbekend en exceptions zijn nog niet geïmplementeerd.

Voorbeeldberichten: [Webshop](webshop.md) (order) · [Control Tower](control-tower.md) (berichtdefinitie OrderReceived) · [Starten en tests](../../../code/supply-chain-poc/README.md)

## Fouten en gedragsregels

Onderstaande generieke regels gelden voor de voorgestelde ketencontracten en PoC. **Printz v1 volgt de eigen [endpointtabel](printz.md)**: onder meer 400 voor validatie, 500 INTERNAL_ERROR, unieke itemId met 409 en JWT-rol PRINTZ. De Printz-referentie voegt geen Idempotency-Key-header of extra handover-/quality-checkroute toe.

| Code | Betekenis |
| --- | --- |
| 400 | Ongeldige JSON of ontbrekende/ongeldige aanvraag-ID |
| 401 / 403 | Geen geldige identiteit / geen rechten |
| 404 | Onbekende resource |
| 409 | Inhoudelijk idempotentieconflict, voorraadtekort of ongeldige statusovergang |
| 413 / 415 | Bericht te groot / onjuist contenttype |
| 422 | Ongeldige inhoud, zoals ontbrekend adres of ongeldige aantallen |
| 503 | Afhankelijkheid of opslag niet beschikbaar |

Gebruik voor voorgestelde ketenmutaties de resource/event-ID als idempotentiesleutel; de eerste orderaanvraag heeft een aparte Idempotency-Key omdat het order-ID nog niet bestaat. Printz-creatie houdt de referentieregel aan: een reeds bestaande itemId geeft 409. Identiteiten komen uit de toegangscontrole, niet uitsluitend uit een door de cliënt opgegeven source-veld. Een schema valideert structuur; bevoegdheid, bewijs en toegestane statusovergang vereisen aanvullende serverregels.

De klantcommunicatie- en klachtroutes behoren tot Control Tower. DHL heeft één contract voor drie trajecten, met NL/INT-tracking binnen dezelfde service. De [afstemmingsnotitie](../design-consistency.md) legt deze servicegrenzen en de koppeling tussen interne Printz-statussen en ketenevents vast.

De voorraadstub toont geen echte reservering en voorkomt geen overselling tussen echte orders. De lokale services zijn een prototype en worden niet automatisch aangesloten op de bestaande gateway/frontend of op externe organisaties. De volgende integratietaken moeten echte reservering, service-authenticatie, alle partner-events en besluiten realiseren.

## Reviewkeuzes

Bevestig vóór productie de endpointnamen, organisatie-/service-identiteiten, gebruikersautorisatie, correctie van late events, bewijsvalidatie, retentie, retry/escalatie en transactionele reservering/compensatie. Dit blokkeert lokaal prototypen niet.
