# API-contracten en berichten

Concept voor review · #190 / #180. [Stroomcatalogus](flows.md) verbindt DFD-F-ID's met contracten. [Logisch datamodel](../erd/README.md) beschrijft de eigenaars en relaties. Endpointnamen zijn ontwerpkeuzes, geen bestaande partnerafspraken.

| Organisatie | Contract | Status |
| --- | --- | --- |
| Webshop | [API-specificatie](webshop.md) | Losse demo verwijderd; realisatie volgt de webshop-service |
| Import | [API-specificatie](import.md) | `POST /import/shipments` en `GET /import/shipments` werken lokaal voor R06-US-01; detail- en eventroutes blijven ontwerp |
| Magazijn | [API-specificatie](warehouse.md) | Ontwerp; oude vaste voorraadstub verwijderd |
| Printz | [API-specificatie v1 (referentie)](printz.md) | Vijf routes conform aangeleverde referentie; volledige uitvoering nog ontwerp |
| DHL | [API-specificatie](dhl.md) | Ontwerp; geen echte DHL-verbinding |
| Control Tower | [API-specificatie](control-tower.md) | Orderontvangst en DHL/Printz-uitzonderingen in backendservice; overzicht in Svelte via gateway |

De draw.io-platen beschrijven het ontwerp; voor de actuele realisatiestatus geldt deze tabel en de gekoppelde contractuitwerking. Elke specificatie is één draw.io-blad (met PNG-export) in de stijl van de Printz-referentie: algemeen, endpoints met F-nummers en status (PoC of ontwerp), gedragsregels, berichtdefinities, foutafhandeling en een JSON-voorbeeld. Er zijn geen afzonderlijke JSON-contractbestanden; de draw.io-specificatie is leidend. Er zijn geen echte externe serveradressen of credentials opgenomen.

## Uitgevoerde slice

De [Control Tower-service](../../../code/backend/control-tower-service/README.md) ontvangt OrderReceived en DHL/Printz exception.raised. Ontvangen event en afzonderlijke projectie worden atomair opgeslagen. Een exacte herhaling geeft 200 met duplicate=true; een nieuw event 201; gewijzigde inhoud bij dezelfde sleutel 409. Een uitzondering verandert de bevestigde orderstatus niet.

Het overzicht staat in de bestaande Svelte-app op /control-tower en gaat via de API-gateway. Beide leesroutes vereisen een bestaande ADMIN-sessie. ETA blijft onbekend zonder bevestigde gegevens. De losse webshopdemo en voorraadstub zijn verwijderd; daarmee is geen complete webshop-magazijnintegratie gerealiseerd.

Zie [Control Tower-contract](control-tower-exceptions.md) voor de precieze validatie, foutcodes, toegang en beperkingen. De overige organisatiespecificaties en diagrammen blijven ontwerp waar geen concrete implementatie is vermeld.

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
