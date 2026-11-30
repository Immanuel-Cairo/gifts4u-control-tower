# DFD Level 0 — Webshop / Orders

Requirements: FR-WEB-01 t/m 06. Onderdeel van #182 / #180.

![DFD Webshop / Orders](webshop.png)

[Bewerkbare draw.io-bron](webshop.drawio) · [Stroomcatalogus](../api/flows.md) · [Ontwerpafstemming](../design-consistency.md)

Eén organisatieproces met externe partijen. Goederenbewegingen worden als bevestigingsgegevens getoond.

| Stroom | Van → naar | Gegevens |
| --- | --- | --- |
| F01 | Klant → Webshop / Orders | Bestelling, adres, regels en ontwerpverwijzing |
| F02 | Webshop / Orders → Klant | Order-ID, synchronisatie en acceptatieresultaat |
| F03 | Webshop / Orders → Magazijn / Voorraad | SKU voor beschikbaarheidscontrole |
| F04 | Magazijn / Voorraad → Webshop / Orders | Fysieke, gereserveerde en beschikbare voorraad |
| F05 | Webshop / Orders → Magazijn / Voorraad | Reservering met orderregels en Printz-item-/ontwerpcontext |
| F06 | Magazijn / Voorraad → Webshop / Orders | Reservering of tekort met ontbrekend aantal |
| F07 | Webshop / Orders → Printz / Bedrukking | Orderregels en goedgekeurde ontwerpversie |
| F13 | Webshop / Orders → DHL / Transport | Minimale aflevergegevens van de order |
| F14 | DHL / Transport → Webshop / Orders | Order-ID voor aflevergegevens |
| F15 | Webshop / Orders → Control Tower | Order Received met order-ID, bron en tijdstip |
| F20 | Webshop / Orders → Control Tower | Klantupdateverzoek met eventreferentie |
| F21 | Control Tower → Webshop / Orders | Communicatieresultaat en verzendstatus |
