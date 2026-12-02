# DFD Level 0 — Leverancier Hongkong / Import

Requirements: FR-IMP-01 t/m 05. Onderdeel van #182 / #180.

![DFD Leverancier Hongkong / Import](import.png)

[Bewerkbare draw.io-bron](import.drawio) · [Stroomcatalogus](../api/flows.md) · [Ontwerpafstemming](../design-consistency.md)

Eén organisatieproces met externe partijen. Goederenbewegingen worden als bevestigingsgegevens getoond.

| Stroom | Van → naar | Gegevens |
| --- | --- | --- |
| F08 | Leverancier / transportbron → Leverancier Hongkong / Import | Partij, zendingreferentie en transportinformatie |
| F09 | Leverancier Hongkong / Import → Magazijn / Voorraad | Bevestigde ontvangst: receipt-ID, SKU en werkelijk aantal |
| F10 | Magazijn / Voorraad → Leverancier Hongkong / Import | Verwerkte ontvangst of registratiefout |
| F16 | Leverancier Hongkong / Import → Control Tower | Partij-event, ETA of importuitzondering |
| F24 | Control Tower → Leverancier Hongkong / Import | Impactoverzicht van orders afhankelijk van partij |
| F30 | Leverancier Hongkong / Import → Control Tower | Partij-ID voor impactbepaling |
| F34 | Leverancier Hongkong / Import → DHL / Transport | Transportboeking Hongkong naar magazijn (INT) |
| F35 | DHL / Transport → Leverancier Hongkong / Import | Geregistreerde importzending en trackinggegevens |
