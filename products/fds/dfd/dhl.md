# DFD Level 0 — DHL / Transport

Status: concept voor teamreview. Onderdeel van #182 / #180. Requirements: FR-DHL-01 t/m 05, NFR-04, NFR-06.

![DFD Level 0 DHL / Transport](dhl.png)

[Bewerkbare draw.io-bron](dhl.drawio) · PNG-voorbeeld geëxporteerd uit dezelfde bron.

Dit is de persoonlijke DHL-oplevering. Het diagram modelleert de DHL-service als één proces (0). Printz, Webshop, Control Tower en de DHL-medewerker staan als externe entiteiten buiten de grens. Pijlen zijn gegevensstromen, geen goederenbewegingen. Interne opslag en Level 1/2-decomposities vallen buiten dit diagram.

De vormgeving volgt het bestaande [componentdiagram](../../../documents/Componentdiagram/compdiagramToverdjallas2.drawio): dezelfde organisatiekleuren (DHL blauw, Printz groen, Webshop oranje, Control Tower geel, gebruiker petrol), witte achtergrond, standaardlettertype, open pijlpunten en een gele legenda.

| Stroom | Van → naar | Gegevens | Interface in DHL-contract |
| --- | --- | --- | --- |
| F12 | Printz → DHL | Verzendklare opdracht: zending-ID, order-ID, opdracht-ID, aantal, ready-event-ID | `POST /dhl/shipments` (ShipmentRequest) |
| F14 | DHL → Webshop | Order-ID voor aflevergegevens | `GET /webshop/orders/{orderId}/delivery` |
| F13 | Webshop → DHL | Minimale aflevergegevens; geen klantfoto of ontwerp (NFR-06) | Antwoord (Address) |
| F19 | DHL → Control Tower | Bevestigde ophaling/aflevering, ETA of transportuitzondering | `POST /control-tower/partner-events` |
| F33 | DHL → Control Tower | Eigenaarfilter `owner=dhl` | `GET /control-tower/actions?owner=dhl` |
| F27 | Control Tower → DHL | Vastgelegde transportactie en eigenaar | Antwoord (ActionList) |
| — | DHL-medewerker → DHL | Transportgebeurtenis met bewijs, capaciteit, probleem of ETA | `POST /dhl/shipments/{id}/events`, `GET /dhl/capacity` |
| — | DHL → DHL-medewerker | Zendingenoverzicht, capaciteitstekort, registratie- en synchronisatieresultaat | `GET /dhl/shipments/{id}`, `GET /dhl/capacity` |

## Implementatiestatus

De [DHL-service](../../../code/backend/dhl-service/README.md) (#207) biedt nu alleen `GET /health` en een eigen tabel `shipments`. De stromen hierboven zijn ontworpen gedrag uit FR-DHL-01 t/m 05, [UC-DHL-02](../use-cases/dhl.md) en het [DHL-contract](../api/dhl.openapi.json); ze zijn nog niet geïmplementeerd.

## Bewerken

Open `dhl.drawio` in diagrams.net of de draw.io-extensie voor VS Code. Exporteer na een wijziging opnieuw naar `dhl.png` (wit, zonder transparantie).
