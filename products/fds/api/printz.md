# API-specificatie Printz-service — versie 1

De aangeleverde specificatie is leidend. Afbeelding en draw.io-bron zijn ongewijzigd verplaatst uit `documents/Printz-service`.

![API-specificatie Printz-service](api-specificatie-printz-service.png)

[Bewerkbare bron](api-specificatie-printz-service.drawio) · [OpenAPI](printz.openapi.json) · [UC-PRT-04](../use-cases/printz.md) · [Stroomcatalogus](flows.md)

Basis: `http://localhost:4000/printz`; via de gateway dezelfde `/printz`-prefix. JSON, `Authorization: Bearer <JWT>`, schrijfacties met rol `PRINTZ`. `changedById` komt uit de JWT, nooit uit de body. De OpenAPI-paden bevatten de prefix al.

| Methode en volledig pad | Invoer | Succes |
| --- | --- | --- |
| GET /printz/print-jobs | Optioneel status en orderId | 200, data-array en meta.count |
| GET /printz/print-jobs/{id} | PrintJob.id | 200, data inclusief statusHistory |
| POST /printz/print-jobs | orderId, itemId, sku, designUrl | 201, RECEIVED; bestaand itemId geeft 409 |
| PATCH /printz/print-jobs/{id}/status | status | 200, bijgewerkte opdracht, historie en F18-update |
| POST /printz/print-jobs/{id}/failures | type, reason | 201, FAILED en historie; meta.controlTowerNotified geeft ontvangstbevestiging aan |

De afbeelding noemt controlTowerNotified zonder nesting; de machineleesbare uitwerking plaatst dit onder meta, overeenkomstig de responsenvelop. Fouten hebben `{error: {code, message}}`: 400 VALIDATION_ERROR, 401 UNAUTHORIZED, 403 FORBIDDEN, 404 PRINT_JOB_NOT_FOUND, 409 INVALID_STATUS_TRANSITION / PRINT_JOB_ALREADY_EXISTS, 500 INTERNAL_ERROR. De endpointtabel in de afbeelding bepaalt welke fouten per operatie gelden.

`RECEIVED → PRINTING → QUALITY_CHECK → READY_TO_SHIP`. Geen stap overslaan. FAILED kan alleen via /failures vanuit PRINTING of QUALITY_CHECK, met PRINT_FAILURE, CAPACITY_SHORTAGE of QUALITY_REJECTED en een reden. READY_TO_SHIP vereist geslaagde personalisatiecontrole. Na FAILED eindigt de uitvoering; CT beslist over vervolg/herdruk. V1 kent geen automatische reset of herdrukroute.

Iedere wijziging krijgt tijdstip en JWT-actor in PrintJobStatusHistory. printingStartedAt wordt bij PRINTING vastgelegd; readyAt bij READY_TO_SHIP. Elke statuswijziging gaat naar POST /control-tower/partner-events (F18). Printing en Ready to Ship zijn ketenlabels; QUALITY_CHECK en FAILED zijn lokale Printz-toestanden. Failure veroorzaakt daarnaast een uitzondering en overschrijft geen bevestigde DHL-status.

Bij READY_TO_SHIP gaat één verzendopdracht naar POST /dhl/shipments (F12). jobId verwijst naar PrintJob.id; het bericht bevat logistieke IDs en aantallen uit de order-/itemcontext, geen designUrl. Niet bevestigde CT- of DHL-overdracht blijft opgeslagen voor retry.

F07 is order-/ontwerpcontext afkomstig van Webshop/Orders, aangeboden door Orders-/Magazijn. F11 bevestigt overdracht van goederen/gereserveerde aantallen; de referentie geeft hiervoor geen apart HTTP-endpoint. Die voorwaarde blijft zichtbaar zonder een verzonnen handover-route toe te voegen.

Dit is een ontwerp. De bestaande Printz-code bevat het datamodel, maar levert nog geen volledige v1-uitvoering.
