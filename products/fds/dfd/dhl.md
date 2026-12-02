# DFD Level 0 — DHL / Transport

Requirements: FR-DHL-01 t/m 05. Onderdeel van #182 / #180.

![DFD DHL / Transport](dhl.png)

[Bewerkbare draw.io-bron](dhl.drawio) · [Stroomcatalogus](../api/flows.md) · [Ontwerpafstemming](../design-consistency.md)

Eén organisatieproces met externe partijen. Goederenbewegingen worden als bevestigingsgegevens getoond.

| Stroom | Van → naar | Gegevens |
| --- | --- | --- |
| F12 | Printz / Bedrukking → DHL / Transport | Verzendklare opdracht, order-ID en aantallen |
| F13 | Webshop / Orders → DHL / Transport | Minimale aflevergegevens van de order |
| F14 | DHL / Transport → Webshop / Orders | Order-ID voor aflevergegevens |
| F19 | DHL / Transport → Control Tower | Ophaling, aflevering, ETA of transportuitzondering |
| F27 | Control Tower → DHL / Transport | Vastgelegde transportactie en eigenaar |
| F33 | DHL / Transport → Control Tower | Eigenaarfilter voor transportacties |
| F34 | Leverancier Hongkong / Import → DHL / Transport | Transportboeking Hongkong naar magazijn (INT) |
| F35 | DHL / Transport → Leverancier Hongkong / Import | Geregistreerde importzending en trackinggegevens |
| F36 | Magazijn / Voorraad → DHL / Transport | Transportboeking magazijn naar Printz (NL) |
| F37 | DHL / Transport → Magazijn / Voorraad | Geregistreerde binnenlandse zending en trackinggegevens |
