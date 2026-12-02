# Afstemming op aangeleverde ontwerpen

De vijf door de gebruiker aangeleverde afbeeldingen zijn de inhoudelijke referenties. Hun bestaande identieke repositorybestanden en draw.io-bronnen zijn verplaatst naar products/fds. De afbeeldingen zijn niet hertekend of inhoudelijk aangepast. De afgeleide ontwerpen hieronder volgen die referenties; dit is geen claim van goedkeuring door andere reviewers of van gerealiseerde functionaliteit.

| Referentie | Definitieve locatie | Afgeleide producten |
| --- | --- | --- |
| 1 — Printz-activity | [PNG](activity/activity-printopdracht-uitvoeren.png) · [draw.io](activity/activity-printopdracht-uitvoeren.drawio) | [Organisatie-activity](activity/printz.md), [use case](use-cases/printz.md) |
| 2 — Printz API v1 | [PNG](api/api-specificatie-printz-service.png) · [draw.io](api/api-specificatie-printz-service.drawio) | [Leesbare specificatie](api/printz.md); de andere vijf API-specificaties volgen deze opmaak in draw.io |
| 3 — Printz DFD | [PNG](dfd/dfd-printopdracht-uitvoeren.png) · [draw.io](dfd/dfd-printopdracht-uitvoeren.drawio) | [DFD-index](dfd/printz.md), [stroomcatalogus](api/flows.md) |
| 4 — UC-PRT-04 | [PNG](use-cases/usecase-printopdracht-uitvoeren.png) · [draw.io](use-cases/usecase-printopdracht-uitvoeren.drawio) | [Specificatie](use-cases/printz.md), [UCD](ucd/printz.md) |
| 5 — Componentdiagram | [JPG](component/system.jpg) · [draw.io](component/system.drawio) | [Interface-/verantwoordelijkheidsmapping](component/README.md), alle zes organisatieontwerpen |

De eerste vier kwamen uit documents/Printz-service, de vijfde uit documents/Componentdiagram. Verouderde Printz-afbeeldingen onder code/backend/printz-service/documents zijn vervangen door een verwijzing naar deze centrale set. De afwijkende PlantUML-componentvariant en gegenereerde Printz-DFD zijn vervangen door de originele referenties.

## Servicegrenzen

- WebshopService beheert orders, items en ontwerpen. Warehouse beheert voorraad/reserveringen en geeft order-/ontwerpcontext door aan Printz. Het voorgestelde reserveringsbericht F05 draagt die context in printJobs; Warehouse controleert de relatie met de gereserveerde items. F07 toont Webshop als logische gegevensbron; dat is geen aparte directe fysieke goederenroute. De gateway bemiddelt serviceverkeer.
- HongKongService beheert importpartijen. Eén DHLService bevat Zendingtracking-INT voor Hongkong → magazijn en Zendingtracking-NL voor magazijn → Printz en Printz → klant. F34–F37 werken de twee eerdere transportboekingen uit; het zijn nieuwe contractdetails bij bestaande verbindingen in het referentiediagram.
- ControlTower bevat eventverwerking, uitzonderings-/besluitenbeheer, klantcommunicatie en eigen opslag. Alle services leveren feiten voor communicatie. De communicatiemodule en het log verhuizen daarom in de afgeleide ontwerpen van Webshop naar CT; er komt geen zevende service bij. F20/F21 zijn verzoek/resultaat; F28/F29 zijn klacht/klantbericht. De klantinterface kan deze CT-functies via de gateway aanbieden.
- De originele componentafbeelding benoemt interfaces op hoofdlijnen. Concrete HTTP-paden, berichtvelden, transportLeg en trackingScope zijn de contractuitwerking, geen toegevoegde componenten in de referentie.

DHL meldt bevestigde feiten per shipment-aggregate met transportLeg en bewijs; een ETA-update blijft daarvan gescheiden. Aflevering van grondstoffen bij magazijn of Printz maakt de klantorder niet Delivered. Alleen de laatste leg kan de klantlevering bevestigen. Importtracking koppelt aan lotId; binnenlandse tracking aan orderId. Deze scheiding geldt ook in de CT-projectie.

## Printz-contract en toestand

V1 heeft precies vijf operaties: lijst, detail, aanmaken, status wijzigen en failure melden onder /printz/print-jobs. Schrijfacties vereisen PRINTZ; changedById komt uit JWT. Aanmaken gebruikt orderId, itemId, sku en designUrl. De job heeft id en afzonderlijke PrintJobStatusHistory. itemId is uniek; een duplicaat geeft 409. De bestaande PoC genereert UUID-order-ID's, terwijl Printz opaque string-order-ID's accepteert. De adapter bewaart dezelfde ID zonder een nieuwe te maken.

RECEIVED → PRINTING → QUALITY_CHECK → READY_TO_SHIP is de enige succesroute. Een failure vanuit PRINTING of QUALITY_CHECK zet de lokale job op FAILED, schrijft historie en meldt een uitzondering. Geen automatische herdruk of reset: Control Tower beslist over vervolg. FAILED/QUALITY_CHECK zijn lokale toestanden, niet nieuwe DHL-transportstatussen. Printing en Ready to Ship kunnen als ketenlabels worden geprojecteerd. Een uitzondering overschrijft geen bevestigd transportfeit.

Bij READY_TO_SHIP volgen F18 naar CT en F12 naar DHL. jobId in F12 is PrintJob.id; aantallen komen uit order-/overdrachtcontext, niet uit een nieuw PrintJob-v1-veld. Ontwerpbestanden gaan niet naar DHL. Een ontbrekende downstream-bevestiging behoudt de lokale wijziging en een opnieuw aan te bieden uitgaand bericht. Volledig succes vereist CT én DHL bevestigd. F11 legt goederenontvangst als preconditie vast; v1 definieert hiervoor geen extra handover-endpoint.

De referentie noemt controlTowerNotified zonder plaats in de JSON-envelop. De uitwerking gebruikt meta.controlTowerNotified; dit is expliciet een uitwerkingskeuze. Idempotente uitgaande events en retry moeten dubbele transportboekingen voorkomen. De exacte retrytermijnen, dead-letterafhandeling en nieuwe-opdrachtstrategie na FAILED blijven implementatie-/reviewkeuzes.

## Reproduceerbaarheid en implementatiegrens

Alle afgeleide diagrammen (DFD, UCD, activity, ERD) en de vijf aanvullende API-specificaties zijn draw.io-bestanden met PNG-export, in de huisstijl van de aangeleverde referenties (zie [README](README.md#diagrammen-drawio-huisstijl)). De PlantUML-bronnen, OpenAPI/JSON-contracten en generatiescripts zijn vervangen; inhoud, F-nummers en berichtvelden zijn overgenomen. De vijf aangeleverde referenties blijven ongewijzigd. De [reviewchecklist](review-checklist.md) blijft beschikbaar voor inhoudelijke peer review.

Deze wijziging past ontwerpproducten en verwijzingen aan. Zij implementeert geen nieuwe endpoints, databasewijzigingen, gatewayroutes of externe DHL-verbinding. De bestaande PoC en services blijven herkenbaar als gedeeltelijke implementaties; de voorstellen moeten bij implementatie op de referentiecontracten worden aangesloten.
