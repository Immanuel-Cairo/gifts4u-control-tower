# DHL-gegevensstromen en API-koppeling

Concept voor review · #190 / #180. De F-ID's komen terug in het [DHL DFD Level 0](../dfd/dhl.md). De nummering is behouden uit de oorspronkelijke ketencatalogus, zodat andere teamleden er hun eigen stromen op kunnen aansluiten.

| ID | Zender | Ontvanger | Gegevens | Interfacevoorstel | Schema |
| --- | --- | --- | --- | --- | --- |
| F12 | Printz / Bedrukking | DHL / Transport | Verzendklare opdracht, order-ID en aantallen | `POST /dhl/shipments` | ShipmentRequest |
| F13 | Webshop / Orders | DHL / Transport | Minimale aflevergegevens van de order | `response GET /webshop/orders/{orderId}/delivery` | Address |
| F14 | DHL / Transport | Webshop / Orders | Order-ID voor aflevergegevens | `GET /webshop/orders/{orderId}/delivery` | DeliveryQuery |
| F19 | DHL / Transport | Control Tower | Ophaling, aflevering, ETA of transportuitzondering | `POST /control-tower/partner-events` | PartnerEvent |
| F27 | Control Tower | DHL / Transport | Vastgelegde transportactie en eigenaar | `response GET /control-tower/actions?owner=dhl` | ActionList |
| F33 | DHL / Transport | Control Tower | Eigenaarfilter voor transportacties | `GET /control-tower/actions?owner=dhl` | ActionQuery |

De endpoints van Webshop en Control Tower zijn hier alleen opgenomen als koppelvlak dat DHL nodig heeft. Hun eigen contracten worden door de verantwoordelijke teamleden opgesteld; dit document legt daar niets voor vast.

## Contractafspraken

- Het oorspronkelijke order-ID blijft gelijk. Zending-ID en event-ID hebben een eigen betekenis.
- Tijdstippen bevatten een tijdzone. `occurredAt` is de gebeurtenistijd; een ETA blijft een schatting.
- Event-ID plus bron identificeren één onveranderlijk bericht. Een exacte retry geeft hetzelfde resultaat; gewijzigde inhoud met dezelfde sleutel is een conflict (409).
- DHL schrijft de lokale wijziging en de uitgaande update atomair. Een retry gebruikt dezelfde inhoud en hetzelfde ID. Een timeout bewijst niet dat de ontvanger niets heeft opgeslagen.
- DHL bezit zijn zendinggegevens; de Control Tower bewaart een projectie en auditspoor. Een uitzondering of ETA verandert de bevestigde status niet.
- Productie vereist brongebonden service-identiteiten en rolgebaseerde autorisatie.

## Data minimaliseren

DHL ontvangt de bestemming en logistieke identifiers, geen klantfoto of ontwerpbestand (NFR-06). Events naar de Control Tower gebruiken metadata en verwijzingen, geen volledige adresgegevens. Bewijs wordt alleen via geautoriseerde detailinterfaces opgehaald.
