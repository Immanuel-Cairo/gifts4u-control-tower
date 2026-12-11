# FDS — Supply Chain

Werkpakket bij [#180](https://github.com/Immanuel-Cairo/gifts4u-control-tower/issues/180), gebaseerd op Mike's door de gebruiker aangeleverde verduidelijking. Status: opgeleverd voor inhoudelijke teamreview; geen docent- of teamgoedkeuring verondersteld.

## Omvang

| Product | Oplevering | Verwachting | Taak |
| --- | --- | --- | --- |
| DFD Level 0 | Zes organisatiecontexten | Zes; geen Level 1/2 | #182 |
| UCD | Zes organisatiediagrammen | Per organisatie gewenst, vooral Control Tower | #183 |
| Use-case-specificatie | Webshop, Printz, DHL, Control Tower | Minimaal drie; één per organisatie gewenst | #184–#186 |
| Activitydiagram | Zes organisatieprocessen | Per organisatie ideaal; niet per use case | #187 |
| ERD | Eén logisch systeemmodel | Minimaal één; organisatieverdeling is keuze | #188 |
| Componentdiagram | Eén ketendiagram met API's | Vijf organisaties + Control Tower | #189 |
| API-contracten | Zes contracten en stroomcatalogus | Data/berichten als basis voor coding | #190 |
| Werkende slice | Webshoporder → HTTP → Control Tower | Iteratief coderen naast ontwerpen | #191 |

## Organisatieoverzicht

| Organisatie | DFD | UCD | Activity | Use case | API | Eigenaar / reviewer |
| --- | --- | --- | --- | --- | --- | --- |
| Webshop / Orders | [Level 0](dfd/webshop.md) | [UCD](ucd/webshop.md) | [Proces](activity/webshop.md) | [Specificatie](use-cases/webshop.md) | [API-specificatie](api/webshop.md) | Team wijst toe |
| Leverancier Hongkong / Import | [Level 0](dfd/import.md) | [UCD](ucd/import.md) | [Proces](activity/import.md) | Uitbreiding na de drie minimumspecificaties | [API-specificatie](api/import.md) | Team wijst toe |
| Magazijn / Voorraad | [Level 0](dfd/warehouse.md) | [UCD](ucd/warehouse.md) | [Proces](activity/warehouse.md) | Uitbreiding na de drie minimumspecificaties | [API-specificatie](api/warehouse.md) | Team wijst toe |
| Printz / Bedrukking | [Level 0](dfd/printz.md) | [UCD](ucd/printz.md) | [Proces](activity/printz.md) | [UC-PRT-04](use-cases/printz.md) | [API-specificatie](api/printz.md) | Team wijst toe |
| DHL / Transport | [Level 0](dfd/dhl.md) | [UCD](ucd/dhl.md) | [Proces](activity/dhl.md) | [Specificatie](use-cases/dhl.md) | [API-specificatie](api/dhl.md) | Team wijst toe |
| Control Tower | [Level 0](dfd/control-tower.md) | [UCD](ucd/control-tower.md) | [Proces](activity/control-tower.md) | [Specificatie](use-cases/control-tower.md) | [API-specificatie](api/control-tower.md) | Team wijst toe |

[Logisch ERD](erd/README.md) · [Componentdiagram](component/README.md) · [Stroomcatalogus](api/flows.md) · [API-status en voorbeelden](api/README.md) · [Control Tower-service en Svelte-frontend](../../code/backend/control-tower-service/README.md)

## Bestaand werk en hergebruik

- De bestaande requirements in [documents/Requirments/GIFTS4U_Requirements.md](../../documents/Requirments/GIFTS4U_Requirements.md) geven de zes functionele organisatiegroepen. Klantcommunicatie is geen zevende organisatie.
- [PR #74](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/74) levert Control Tower-context. De nieuwe set gebruikt dezelfde grens met één beheerder en voegt de vijf andere organisaties en consistente stroom-ID's toe. Oude bronnen blijven behouden voor review.
- [PR #82](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/82) levert de inhoudelijke basis voor de DHL-specificatie; oude verwijzingen naar verwijderde issues worden in dit pakket vervangen door actuele requirements en stories.
- [PR #83](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/83) is een detailflow voor UC-DHL-02. Het nieuwe DHL-activitydiagram omvat ook planning, ETA, uitzonderingen en synchronisatie.
- Bestaand [ERD](../../documents/ERD/gifts4u-erd.svg): User, Order, Item, BlankProduct, ImportShipment(Line), Shipment, Exception en PrintJob zijn hergebruikt als concepten. De nieuwe logische variant maakt reservering, event-identiteit, bewijs en besluit/actie expliciet. Geen automatische databasemigratie.
- Het aangeleverde componentdiagram staat nu ongewijzigd onder [component](component/README.md), met bewerkbare draw.io-bron. De vier Printz-referenties staan bij [activity](activity/printz.md), [DFD](dfd/printz.md), [use case](use-cases/printz.md) en [API](api/printz.md). Zie [afstemming en herkomst](design-consistency.md).
- Printz-service heeft een lege GET-implementatie; de frontend bevat een welkomstpagina. Deze leveren nog geen werkende gegevensuitwisseling. De nieuwe PoC is afzonderlijk uitvoerbaar en wijzigt deze teamcode niet.

## Open reviewpunten

1. Bevestig functionele organisatiegrenzen, juridische namen, eigenaren en reviewers.
2. Bevestig de mandaten voor besluiten: de Control Tower-beheerder registreert namens de bevoegde beslisser. Klantcommunicatie valt volgens de referentie binnen Control Tower.
3. Werk de bevestiging van werkelijke goederenoverdracht verder uit. DHL verzorgt alle drie trajecten; Printz v1 specificeert ontvangst als preconditie en bevat geen aparte handoverroute.
4. Leg voorraad-/reserveringsbeleid vast: leverbelofte vereist een echte reservering; de PoC gebruikt nadrukkelijk een teststub en bewijst dit niet.
5. Bespreek aanvullende specificaties voor Import en Magazijn naast de vier beschikbare specificaties, en laat de organisatiebrede activitydekking beoordelen.
6. Bevestig endpointnamen, service-identiteiten, retentie van bewijs en retry/escalatiebeleid.

Deze vragen verhinderen geen prototyping. Teamreview, afspraken en Mike's antwoorden blijven open; er zijn geen berichten namens het team verzonden.

## Werkwijze

Elke taak heeft een eigen PR naar develop. Gewone ontwikkeling volgt werkbranch → develop → release; master is uiteindelijke productie buiten dit werkpakket. Review en merge worden door het team gedaan. De parent #180 wordt niet gesloten door één gedeeltelijke PR.

## Diagrammen: draw.io-huisstijl

Alle FDS-diagrammen en API-specificaties zijn draw.io-bestanden (`.drawio`) met een PNG-export ernaast. Open en bewerk ze in [draw.io / diagrams.net](https://app.diagrams.net) of de draw.io-extensie in VS Code, en exporteer na een wijziging opnieuw naar PNG (Bestand → Exporteren als → PNG, zoom 150%, witte achtergrond) met dezelfde bestandsnaam. Er zijn geen PlantUML-bronnen of JSON-contracten meer.

De huisstijl volgt de aangeleverde Printz-referenties, zodat alle producten consistent en leesbaar zijn:

| Element | Stijl |
| --- | --- |
| Titel | Linksboven, Helvetica 22 pt vet, "Diagramtype: Organisatie" |
| Eigen proces / systeem / use case | Groen `#d5e8d4`, rand `#82b366` (DFD-cirkel, use-case-ellips, swimlane-kop) |
| Externe entiteit / actor | Paars `#e1d5e7`, rand `#9673a6` |
| Beslissing en samenvoeging | Geel `#fff2cc`, rand `#d6b656` |
| Tabelkoppen (API-specificaties) | Blauw `#dae8fc` |
| Tekst | Helvetica 12–13 pt; labels met witte achtergrond zodat lijnen tekst niet kruisen |
| Lijnen | Recht/haaks, donkergrijs; DFD-stromen gegroepeerd per partner met F-nummer vooraan |
| Legenda | Kader onderaan met betekenis van kleuren en symbolen |
| ERD | Kader en kopkleur per eigenaar-organisatie, kraaienpootnotatie, PK/FK/U-kolom |
| API-specificatie | Algemeen · Endpoints · Gedragsregels · Berichten · Foutafhandeling · JSON-voorbeeld |
