# API-specificatie — Control Tower

Concept voor review · #190 / #180. De specificatie staat in draw.io in dezelfde huisstijl als de [Printz-referentie](printz.md): algemeen, endpoints, gedragsregels, berichten, foutafhandeling en een JSON-voorbeeld. Endpointnamen zijn ontwerpkeuzes, geen bestaande partnerafspraken.

![API-specificatie Control Tower](control-tower.png)

[Bewerkbare bron](control-tower.drawio) · [Stroomcatalogus](flows.md) · [API-overzicht](README.md) · [Ontwerpafstemming](../design-consistency.md)

**Status:** POST /control-tower/events en GET /control-tower/orders draaien in de Control Tower-backendservice. De Svelte-route /control-tower gebruikt de API-gateway; beide leesroutes vereisen ADMIN. R32-US-01 / #149 voegt POST /control-tower/partner-events voor DHL/Printz `exception.raised` en GET /control-tower/exceptions toe; zie [contractuitwerking en grenzen](control-tower-exceptions.md). Overige partner-eventtypen en routes blijven ontwerp, waaronder de klantcommunicatiemodule (customer-updates, complaints).
