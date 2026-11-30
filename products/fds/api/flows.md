# Gegevensstromen en contracten

Handmatig bijgehouden. Berichtdefinities staan in de draw.io-API-specificaties per organisatie. [Componentdiagram](../component/README.md) en [ontwerpafstemming](../design-consistency.md) bepalen de servicegrenzen.

F07: logische Webshop-gegevens worden door Warehouse aan Printz doorgegeven. F11 specificeert de fysieke ontvangst als preconditie; de referentie definieert geen handoverroute. F20/F21 en F28/F29 horen bij de klantcommunicatiemodule in Control Tower. F34–F37 maken de twee eerdere DHL-trajecten uit het componentdiagram expliciet. Tracking gebruikt `GET /dhl/shipments/{shipmentId}`.

| ID | Van → naar | Gegevens | Interface | Bericht (in API-specificatie) |
| --- | --- | --- | --- | --- |
| F01 | Klant → Webshop / Orders | Bestelling, adres, regels en ontwerpverwijzing | POST /webshop/orders | [OrderRequest](webshop.md) |
| F02 | Webshop / Orders → Klant | Order-ID, synchronisatie en acceptatieresultaat | response POST /webshop/orders | [OrderResult](webshop.md) |
| F03 | Webshop / Orders → Magazijn / Voorraad | SKU voor beschikbaarheidscontrole | GET /warehouse/stock/{sku} | [StockQuery](warehouse.md) |
| F04 | Magazijn / Voorraad → Webshop / Orders | Fysieke, gereserveerde en beschikbare voorraad | response GET /warehouse/stock/{sku} | [Stock](warehouse.md) |
| F05 | Webshop / Orders → Magazijn / Voorraad | Reservering met orderregels en Printz-item-/ontwerpcontext | POST /warehouse/reservations | [Reservation](warehouse.md) |
| F06 | Magazijn / Voorraad → Webshop / Orders | Reservering of tekort met ontbrekend aantal | response POST /warehouse/reservations | [ReservationResult](warehouse.md) |
| F07 | Webshop / Orders → Printz / Bedrukking | Orderregels en goedgekeurde ontwerpversie | POST /printz/print-jobs | [PrintJobCreate](printz.md) |
| F08 | Leverancier / transportbron → Leverancier Hongkong / Import | Partij, zendingreferentie en transportinformatie | POST /import/shipments | [ImportShipment](import.md) |
| F09 | Leverancier Hongkong / Import → Magazijn / Voorraad | Bevestigde ontvangst: receipt-ID, SKU en werkelijk aantal | POST /warehouse/receipts | [Receipt](warehouse.md) |
| F10 | Magazijn / Voorraad → Leverancier Hongkong / Import | Verwerkte ontvangst of registratiefout | response POST /warehouse/receipts | [ReceiptResult](warehouse.md) |
| F11 | Magazijn / Voorraad → Printz / Bedrukking | Bevestigde overdracht en gereserveerde aantallen | Logistieke preconditie; geen aparte HTTP-route in Printz v1 | [Handover](warehouse.md) |
| F12 | Printz / Bedrukking → DHL / Transport | Verzendklare opdracht, order-ID en aantallen | POST /dhl/shipments | [CustomerShipmentRequest](dhl.md) |
| F13 | Webshop / Orders → DHL / Transport | Minimale aflevergegevens van de order | response GET /webshop/orders/{orderId}/delivery | [Address](webshop.md) |
| F14 | DHL / Transport → Webshop / Orders | Order-ID voor aflevergegevens | GET /webshop/orders/{orderId}/delivery | [DeliveryQuery](webshop.md) |
| F15 | Webshop / Orders → Control Tower | Order Received met order-ID, bron en tijdstip | POST /control-tower/events | [OrderReceived](control-tower.md) |
| F16 | Leverancier Hongkong / Import → Control Tower | Partij-event, ETA of importuitzondering | POST /control-tower/partner-events | [PartnerEvent](control-tower.md) |
| F17 | Magazijn / Voorraad → Control Tower | Voorraadsnapshot, Stock Received of Sent to Print | POST /control-tower/partner-events | [PartnerEvent](control-tower.md) |
| F18 | Printz / Bedrukking → Control Tower | Printing, Ready to Ship of printuitzondering | POST /control-tower/partner-events | [PartnerEvent](control-tower.md) |
| F19 | DHL / Transport → Control Tower | Ophaling, aflevering, ETA of transportuitzondering | POST /control-tower/partner-events | [PartnerEvent](control-tower.md) |
| F20 | Webshop / Orders → Control Tower | Klantupdateverzoek met eventreferentie | POST /control-tower/customer-updates | [CustomerUpdate](control-tower.md) |
| F21 | Control Tower → Webshop / Orders | Communicatieresultaat en verzendstatus | response POST /control-tower/customer-updates | [CommunicationResult](control-tower.md) |
| F22 | Control Tower-beheerder → Control Tower | Filter, beoordeling en bevoegd genomen besluit | POST /control-tower/decisions | [Decision](control-tower.md) |
| F23 | Control Tower → Control Tower-beheerder | Orderoverzicht, historie, ETA en uitzonderingen | response GET /control-tower/orders | [OrderList](control-tower.md) |
| F24 | Control Tower → Leverancier Hongkong / Import | Impactoverzicht van orders afhankelijk van partij | response GET /control-tower/impact/{lotId} | [Impact](control-tower.md) |
| F25 | Control Tower → Magazijn / Voorraad | Vastgelegde voorraadactie en eigenaar | response GET /control-tower/actions?owner=warehouse | [ActionList](control-tower.md) |
| F26 | Control Tower → Printz / Bedrukking | Vastgelegde productieactie en eigenaar | response GET /control-tower/actions?owner=printz | [ActionList](control-tower.md) |
| F27 | Control Tower → DHL / Transport | Vastgelegde transportactie en eigenaar | response GET /control-tower/actions?owner=dhl | [ActionList](control-tower.md) |
| F28 | Klant → Control Tower | Klacht en orderreferentie | POST /control-tower/complaints | [Complaint](control-tower.md) |
| F29 | Control Tower → Klant | Klantupdate of klachtbevestiging | response / klantcommunicatie | [CustomerUpdate](warehouse.md) |
| F30 | Leverancier Hongkong / Import → Control Tower | Partij-ID voor impactbepaling | GET /control-tower/impact/{lotId} | [ImpactQuery](control-tower.md) |
| F31 | Magazijn / Voorraad → Control Tower | Eigenaarfilter voor voorraadacties | GET /control-tower/actions?owner=warehouse | [ActionQuery](control-tower.md) |
| F32 | Printz / Bedrukking → Control Tower | Eigenaarfilter voor productieacties | GET /control-tower/actions?owner=printz | [ActionQuery](control-tower.md) |
| F33 | DHL / Transport → Control Tower | Eigenaarfilter voor transportacties | GET /control-tower/actions?owner=dhl | [ActionQuery](control-tower.md) |
| F34 | Leverancier Hongkong / Import → DHL / Transport | Transportboeking Hongkong naar magazijn (INT) | POST /dhl/shipments | [ImportTransportRequest](dhl.md) |
| F35 | DHL / Transport → Leverancier Hongkong / Import | Geregistreerde importzending en trackinggegevens | response POST /dhl/shipments | [Shipment](dhl.md) |
| F36 | Magazijn / Voorraad → DHL / Transport | Transportboeking magazijn naar Printz (NL) | POST /dhl/shipments | [WarehouseTransportRequest](dhl.md) |
| F37 | DHL / Transport → Magazijn / Voorraad | Geregistreerde binnenlandse zending en trackinggegevens | response POST /dhl/shipments | [Shipment](dhl.md) |
