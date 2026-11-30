# Componentdiagram — microservice-architectuur

PR #200 gebruikt het aangeleverde componentdiagram uit `documents/Componentdiagram` als architectuurbasis. Afbeelding en bewerkbare bron zijn ongewijzigd verplaatst; de eerdere afwijkende PlantUML-variant is vervangen.

![Componentdiagram](system.jpg)

[Bewerkbare draw.io-bron](system.drawio) · [Stroomcatalogus](../api/flows.md) · [API-contracten](../api/README.md) · [Afstemming en bronherkomst](../design-consistency.md)

| Component / verbinding uit de referentie | Interface en verantwoordelijkheid |
| --- | --- |
| Webshop-frontend → WebshopService | Orders-API; Orderbeheer en Orderdatabase. POST /webshop/orders en GET /webshop/orders/{orderId}. |
| WebshopService → WareHouseService | Voorraad-API: /warehouse/stock/{sku} en /warehouse/reservations. |
| HongKongService ↔ WareHouseService | Import-API: partijen en werkelijk ontvangen aantallen. |
| WareHouseService → PrintzService | Printopdracht-API: /printz/print-jobs, /{id}, /{id}/status en /{id}/failures. F07 benoemt de logische oorsprong van order/ontwerp bij Webshop; Orders-/Magazijn levert die context aan Printz bij Sent to Print. |
| HongKongService → DHLService | Zendingen-API voor Hongkong → magazijn; Zendingtracking-INT (F34/F35). |
| WareHouseService → DHLService | Zendingen-API voor magazijn → Printz; Zendingtracking-NL (F36/F37). |
| PrintzService → DHLService | Zendingen-API voor Printz → klant; Zendingtracking-NL. POST /dhl/shipments na READY_TO_SHIP (F12). |
| Alle services → API-gateway → ControlTower | Events-API; eventverwerker ontvangt ketenfeiten/uitzonderingen via /control-tower/events en /control-tower/partner-events (F15–F19). |
| Dashboard → ControlTower | Dashboard-API; overzicht, uitzonderings- en besluitenbeheer, acties en impact. |
| Klantcommunicatiemodule binnen ControlTower | Alle services kunnen bijdragen. CT bewaart berichten/resultaten via /control-tower/customer-updates en /control-tower/complaints (F20/F21/F28/F29). Geen zevende service of Webshop-eigenaarschap. |

De tekening toont hoofdcomponenten en interfaces; de contracten werken de HTTP-operaties uit. Gateway en authenticatie zijn infrastructuur. De twee trackingcomponenten horen bij één DHLService. Order-, voorraad- en CT-opslag blijven gescheiden. Fysiek vervoer loopt via DHL; een API-aanroep bewijst geen ophaling of aflevering.

De partners zijn gesimuleerde organisaties. De PoC bewijst Webshop → HTTP → Control Tower voor Order Received; de DHL-servicebasis heeft een healthcheck en database. Andere interfaces blijven ontwerp. Deze PR wijzigt geen applicatiegedrag of databases.
