# DFD Level 0 — Magazijn / Voorraad

Requirements: FR-MAG-01 t/m 06. Onderdeel van #182 / #180.

![DFD Magazijn / Voorraad](warehouse.png)

[Bewerkbare draw.io-bron](warehouse.drawio) · [Stroomcatalogus](../api/flows.md) · [Ontwerpafstemming](../design-consistency.md)

Eén organisatieproces met externe partijen. Goederenbewegingen worden als bevestigingsgegevens getoond.

| Stroom | Van → naar | Gegevens |
| --- | --- | --- |
| F03 | Webshop / Orders → Magazijn / Voorraad | SKU voor beschikbaarheidscontrole |
| F04 | Magazijn / Voorraad → Webshop / Orders | Fysieke, gereserveerde en beschikbare voorraad |
| F05 | Webshop / Orders → Magazijn / Voorraad | Reservering met orderregels en Printz-item-/ontwerpcontext |
| F06 | Magazijn / Voorraad → Webshop / Orders | Reservering of tekort met ontbrekend aantal |
| F09 | Leverancier Hongkong / Import → Magazijn / Voorraad | Bevestigde ontvangst: receipt-ID, SKU en werkelijk aantal |
| F10 | Magazijn / Voorraad → Leverancier Hongkong / Import | Verwerkte ontvangst of registratiefout |
| F11 | Magazijn / Voorraad → Printz / Bedrukking | Bevestigde overdracht en gereserveerde aantallen |
| F17 | Magazijn / Voorraad → Control Tower | Voorraadsnapshot, Stock Received of Sent to Print |
| F25 | Control Tower → Magazijn / Voorraad | Vastgelegde voorraadactie en eigenaar |
| F31 | Magazijn / Voorraad → Control Tower | Eigenaarfilter voor voorraadacties |
| F36 | Magazijn / Voorraad → DHL / Transport | Transportboeking magazijn naar Printz (NL) |
| F37 | DHL / Transport → Magazijn / Voorraad | Geregistreerde binnenlandse zending en trackinggegevens |
