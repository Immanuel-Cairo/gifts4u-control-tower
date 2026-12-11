# API-specificatie — Leverancier Hongkong / Import

Concept voor review · #190 / #180. De specificatie staat in draw.io in dezelfde huisstijl als de [Printz-referentie](printz.md): algemeen, endpoints, gedragsregels, berichten, foutafhandeling en een JSON-voorbeeld. Endpointnamen zijn ontwerpkeuzes, geen bestaande partnerafspraken.

![API-specificatie Leverancier Hongkong / Import](import.png)

[Bewerkbare bron](import.drawio) · [Stroomcatalogus](flows.md) · [API-overzicht](README.md) · [Ontwerpafstemming](../design-consistency.md)

**Status:** Gedeeltelijk geïmplementeerd. R06-US-01 werkt lokaal: `POST /import/shipments` registreert leverancier, uniek zendingnummer en SKU-regels; `GET /import/shipments` ondersteunt het frontendoverzicht. De detail- en eventroutes en overige integraties blijven ontwerp. Registratie legt aankomende voorraad vast en boekt geen fysieke magazijnvoorraad.
