# DHL API-contract en berichten

Concept voor review · #190 / #180. Persoonlijke DHL-oplevering. De [stroomcatalogus](flows.md) verbindt de F-ID's uit het DHL-DFD met het contract. Endpointnamen zijn ontwerpkeuzes, geen bestaande partnerafspraken.

| Organisatie | Contract | Status |
| --- | --- | --- |
| DHL / Transport | [OpenAPI](dhl.openapi.json) | Ontwerp (`x-implementation: proposed`); geen echte DHL-verbinding |

| Methode en pad | Operatie | Doel |
| --- | --- | --- |
| `POST /dhl/shipments` | createShipment | Verzendklare opdracht aanmelden (F12) |
| `GET /dhl/shipments/{shipmentId}` | readShipment | Zending, vervoersfase, ETA en bestemming tonen (FR-DHL-01) |
| `POST /dhl/shipments/{shipmentId}/events` | recordTransportEvent | Ophaling/aflevering met bewijs, ETA-wijziging of transportuitzondering (FR-DHL-02/04/05) |
| `GET /dhl/capacity?date=` | readCapacity | Geplande vraag, beschikbare capaciteit en tekort per datum (FR-DHL-03) |

Het contract gebruikt OpenAPI 3.0.3 met de gedeelde [schemas.json](schemas.json). De schema's van andere organisaties blijven daarin staan omdat DHL ernaar verwijst (Address, Exception, PartnerEvent) en omdat het bestand gezamenlijk wordt gebruikt. Regenereer met `node products/fds/api/build-contracts.mjs`. Er zijn geen echte externe serveradressen of credentials opgenomen.

## Implementatiestatus

De [DHL-service](../../../code/backend/dhl-service/README.md) (#207) implementeert nu alleen `GET /health`. De tabel `shipments` gebruikt intern de fasen `PENDING_PICKUP`, `IN_TRANSIT` en `DELIVERED`, overeenkomend met *Ready to Ship*, *In Transit* en *Delivered* in dit contract. De interne modelnamen zijn geen publiek contract. Alle routes hierboven zijn nog te implementeren.

## Fouten en gedragsregels

| Code | Betekenis |
| --- | --- |
| 400 | Ongeldige JSON of ontbrekende/ongeldige aanvraag-ID |
| 401 / 403 | Geen geldige identiteit / geen rechten |
| 404 | Onbekende zending |
| 409 | Inhoudelijk idempotentieconflict of ongeldige statusovergang |
| 413 / 415 | Bericht te groot / onjuist contenttype |
| 422 | Ongeldige inhoud, zoals ontbrekend bewijs of adres |
| 503 | Afhankelijkheid of opslag niet beschikbaar |

Gebruik het event-ID als idempotentiesleutel. Identiteiten komen uit de toegangscontrole, niet uitsluitend uit een door de cliënt opgegeven `source`-veld. Een schema valideert structuur; bevoegdheid, bewijs en de toegestane overgang Ready to Ship → In Transit → Delivered vereisen aanvullende serverregels (zie [UC-DHL-02](../use-cases/dhl.md)).

## Reviewkeuzes

Bevestig vóór productie de endpointnamen, service-identiteiten, gebruikersautorisatie, correctie van late events, bewijsvalidatie, retentie en het retry- en escalatiebeleid (UC-DHL-02 O1–O4). Dit blokkeert lokaal prototypen niet.
