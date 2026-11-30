# DFD Level 0 — Printz / Bedrukking

Requirements: FR-PRT-01 t/m 05. Onderdeel van #182 / #180.

![DFD Printz / Bedrukking](dfd-printopdracht-uitvoeren.png)

[Bewerkbare bron](dfd-printopdracht-uitvoeren.drawio) · [Stroomcatalogus](../api/flows.md) · [Ontwerpafstemming](../design-consistency.md)

Eén organisatieproces met externe partijen. Goederenbewegingen worden als bevestigingsgegevens getoond.

Dit is de ongewijzigde aangeleverde referentie. F07 heeft Webshop als logische gegevensbron; Warehouse geeft deze context door via de Printopdracht-API. F11 is een logistieke preconditie, geen extra endpoint in het v1-contract. De medewerker bedient de vijf routes in de [Printz-specificatie](../api/printz.md).

| Stroom | Van → naar | Gegevens |
| --- | --- | --- |
| F07 | Webshop / Orders → Printz / Bedrukking | Orderregels en goedgekeurde ontwerpversie |
| F11 | Magazijn / Voorraad → Printz / Bedrukking | Bevestigde overdracht en gereserveerde aantallen |
| F12 | Printz / Bedrukking → DHL / Transport | Verzendklare opdracht, order-ID en aantallen |
| F18 | Printz / Bedrukking → Control Tower | Printing, Ready to Ship of printuitzondering |
| F26 | Control Tower → Printz / Bedrukking | Vastgelegde productieactie en eigenaar |
| F32 | Printz / Bedrukking → Control Tower | Eigenaarfilter voor productieacties |
