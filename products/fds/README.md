# FDS — DHL / Transport

Dit overzicht bevat de persoonlijke DHL-opleveringen bij [#180](https://github.com/Immanuel-Cairo/gifts4u-control-tower/issues/180). De projectbrede verwachtingen staan in [products.md](../products.md). Het team verdeelt die; ze zijn niet allemaal persoonlijke DHL-taken.

## DHL-opleveringen

De links openen de actuele taakbranches, zodat de producten ook vóór het samenvoegen van de PR's te bekijken zijn.

| Product | Artefact | Taak en review |
| --- | --- | --- |
| DFD Level 0 | [DHL-context en gegevensstromen](https://github.com/Immanuel-Cairo/gifts4u-control-tower/blob/feature/us-182-fds-dfd/products/fds/dfd/dhl.md) | #182 / [PR #193](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/193) |
| Use-case-diagram | [DHL-actoren en use cases](https://github.com/Immanuel-Cairo/gifts4u-control-tower/blob/feature/us-183-fds-ucd/products/fds/ucd/dhl.md) | #183 / [PR #194](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/194) |
| Use-case-specificatie | [UC-DHL-02 Transportstatus registreren met bewijs](https://github.com/Immanuel-Cairo/gifts4u-control-tower/blob/feature/us-185-fds-uc-dhl/products/fds/use-cases/dhl.md) | #185 / [PR #196](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/196) |
| Activitydiagram | [DHL-organisatieproces](https://github.com/Immanuel-Cairo/gifts4u-control-tower/blob/feature/us-187-fds-activity/products/fds/activity/dhl.md) | #187 / [PR #198](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/198) |
| API-specificatie | [DHL-contract en gegevensstromen](https://github.com/Immanuel-Cairo/gifts4u-control-tower/blob/feature/us-190-fds-api/products/fds/api/README.md) | #190 / [PR #201](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/201) |
| DHL-service | [Servicebasis: `GET /health` en tabel `shipments`](https://github.com/Immanuel-Cairo/gifts4u-control-tower/blob/feature/us-207-dhl-service-setup/code/backend/dhl-service/README.md) | #207 / [PR #208](https://github.com/Immanuel-Cairo/gifts4u-control-tower/pull/208) |

Webshop, Printz en Control Tower komen in de DHL-diagrammen alleen voor als externe entiteiten of actoren. Hun eigen diagrammen, specificaties, contracten en code zijn uit dit persoonlijke werkpakket verwijderd.

## Diagrammen

De drie DHL-diagrammen zijn native draw.io-bestanden (`dhl.drawio`) met afzonderlijk bewerkbare vormen, labels en verbindingen. Ernaast staat een PNG-export voor weergave op GitHub, zoals bij het bestaande ERD en componentdiagram.

De vormgeving volgt het bestaande [componentdiagram](../../documents/Componentdiagram/compdiagramToverdjallas2.drawio). Elke organisatie heeft dezelfde vul- en lijnkleur: DHL `#B8E0F2`/`#10739E`, Webshop `#FAD4A8`/`#E0954F`, Printz `#C9E6B5`/`#82B366` en Control Tower `#FBE9B0`/`#D6B656`. De gebruiker is petrol (`#5BBFC1`/`#1B7A7D`). Verder gelden een witte achtergrond, het standaardlettertype, een vette titel *GIFTS-4-U – …* en een gele legendanotitie.

Bewerk de diagrammen in diagrams.net of de draw.io-extensie voor VS Code, en exporteer daarna de PNG opnieuw.

## Bestaande teamdiagrammen

Het bestaande [ERD](../../documents/ERD/gifts4u-erd.drawio) en [componentdiagram](../../documents/Componentdiagram/compdiagramToverdjallas2.drawio) blijven de gezamenlijke teamreferenties en zijn niet gewijzigd.

## Inhoudelijke review

Gebruik de [DHL-reviewchecklist](review-checklist.md). Controleer de DHL-grens en gegevensstromen tegen de [requirements](../../documents/Requirments/GIFTS4U_Requirements.md). Bespreek de overdracht met Printz, het afleverbewijs, de ETA, uitzonderingen en synchronisatie met de betrokken teamleden. Een rendercontrole is geen inhoudelijke teamgoedkeuring.

## Werkwijze

Elke taak heeft een eigen PR naar develop. Gewone ontwikkeling volgt werkbranch → develop → release; master is de uiteindelijke productie. Review en merge worden door het team gedaan. Trackingissue #180 blijft open voor het projectbrede werk.
