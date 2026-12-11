# API-specificatie — DHL / Transport

Concept voor review · #190 / #180. De specificatie staat in draw.io in dezelfde huisstijl als de [Printz-referentie](printz.md): algemeen, endpoints, gedragsregels, berichten, foutafhandeling en een JSON-voorbeeld. Endpointnamen zijn ontwerpkeuzes, geen bestaande partnerafspraken.

![API-specificatie DHL / Transport](dhl.png)

[Bewerkbare bron](dhl.drawio) · [Stroomcatalogus](flows.md) · [API-overzicht](README.md) · [Ontwerpafstemming](../design-consistency.md)

**Status:** Ontwerp; geen echte DHL-verbinding. Eén contract voor drie trajecten (INT/NL-tracking binnen dezelfde DHLService).

## Leesfunctionaliteit R21-US-01 / #127

De service implementeert een eerste leesprojectie op het bestaande Shipment-model. Het diagram blijft het bredere doelcontract; schrijfoperaties, trajectcontext en bewijsregistratie zijn nog niet geïmplementeerd. Het scherm `/dhl` volgt het [prototype](../../prototype/index.html) voor informatiehiërarchie en status/ETA-scheiding. Op verzoek van de gebruiker gebruikt uitsluitend de DHL-werkruimte een geel-rode vormgeving naar de [DHL-website](https://www.dhl.com/nl-nl/home.html) en [track-en-trace](https://www.dhlecommerce.nl/nl/consument/track-en-trace).

De gedeelde DHL-layout toont steeds de fysieke keten Hongkong → Magazijn → Printz → Klant, met DHL internationaal/nationaal op de drie verbindingen. Webshop staat als ordercontext naast de goederenstroom; Control Tower volgt de hele keten. Op mobiel blijven dezelfde verbindingen verticaal zichtbaar. Dit routeoverzicht claimt geen live ordervoortgang: alleen de opgeslagen zendingstatus hieronder is een bevestigd feit. De DHL-styling is begrensd door `.dhl-workspace` en wijzigt geen andere pagina's.

- `GET /dhl/shipments/{shipmentId}` geeft rechtstreeks de onderstaande zending terug, zoals de detailroute in het ontwerp. Het ID is een UUID.
- Aanvullende zoekroute `GET /dhl/shipments?orderId=1001`: exact filter op de oorspronkelijke orderreferentie, één tot 200 tekens. Resultaat `{ data: Shipment[], meta: { count: number } }`; meerdere zendingen per order blijven zichtbaar. Een onbekende order heeft een lege lijst.
- Beide routes lopen via de gateway en vereisen een geldige HS256 JWT van de auth-service met `sub`, `exp` en rol `DHL`. Andere rollen hebben geen toegang. Resultaten krijgen `Cache-Control: no-store`.
- Fouten volgen `{ error: { code, message } }`: 400 ongeldige filter/UUID, 401 ongeldige sessie, 403 verkeerde rol, 404 onbekend detail, 503 opslag of authenticatieconfiguratie niet beschikbaar. De gateway geeft 502 bij onbereikbare DHL-service.

| Publiek veld | Bron / betekenis |
| --- | --- |
| `shipmentId` | Bestaand `Shipment.id` |
| `orderId` | `orderReference`; dezelfde opaque orderreferentie blijft behouden |
| `status` | `PENDING_PICKUP` → `Planned`, `IN_TRANSIT` → `In Transit`, `DELIVERED` → `Delivered` |
| `eta` | `estimatedDeliveryAt` als ISO-tijdstip, of `null` voor onbekend; altijd een schatting |
| `destination` | `recipientName`, `addressLine`, `postalCode`, `city`, `countryCode`; uitsluitend aflevergegevens |

De bestaande opslag heeft één `addressLine`, geen afzonderlijke straat/huisnummer. Deze eerste projectie bewaart dat adres verliesvrij en splitst het niet op basis van een gok. De voorgestelde `Address.street`/`houseNumber` en `transportLeg`/`trackingScope`/`lotId` vragen een latere migratie en betrouwbare invoer; ontbrekende waarden worden niet verzonnen. `Ready to Ship` wordt evenmin afgeleid uit `PENDING_PICKUP`. Het scherm claimt daarom alleen de opgeslagen vervoersfase en toont een ontbrekende ETA als **Nog onbekend**. Klantontwerpen worden niet teruggegeven.

De API verandert geen zendingen. Tests gebruiken een tijdelijke gemigreerde SQLite-database en controleren orderisolatie, meerdere zendingen, fasen, ETA, autorisatie, onbekende resources en opslagfouten. De overige routes in het diagram blijven ontwerp.
