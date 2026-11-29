# Use-case-diagram — DHL / Transport

Concept voor review · #183 / #180 · FR-DHL-01 t/m 05.

![UML-use-casediagram DHL / Transport](dhl.png)

[Bewerkbare draw.io-bron](dhl.drawio) · PNG-voorbeeld geëxporteerd uit dezelfde bron.

Dit is de persoonlijke DHL-oplevering. De systeemgrens is de DHL-service. De vormgeving volgt het bestaande [componentdiagram](../../../documents/Componentdiagram/compdiagramToverdjallas2.drawio): DHL-blauw voor de grens, organisatiekleuren voor externe systemen en petrol voor de menselijke gebruiker.

## Actoren

| Actor | Soort | Rol |
| --- | --- | --- |
| DHL-medewerker | Mens (primair) | Bekijkt zendingen, registreert transportgebeurtenissen, capaciteit, problemen en ETA. |
| Printz-service | Extern systeem | Meldt een verzendklare opdracht aan (F12). |
| Webshop-service | Extern systeem | Levert minimale aflevergegevens (F13/F14). |
| Control Tower | Extern systeem | Ontvangt transportupdates (F19) en levert toegewezen acties (F27/F33). |

## Use cases

| Use case | Requirement / bron |
| --- | --- |
| UC-DHL-01 Zending en vervoersfase bekijken | FR-DHL-01 |
| UC-DHL-02 Transportstatus registreren met bewijs | FR-DHL-02; uitgewerkt in [use-cases/dhl.md](../use-cases/dhl.md) |
| UC-DHL-03 Capaciteit plannen en tekort melden | FR-DHL-03 |
| UC-DHL-04 Adres- of afleverprobleem vastleggen | FR-DHL-04 |
| UC-DHL-05 Gewijzigde ETA vastleggen | FR-DHL-05 |
| Transportupdate delen met Control Tower («include» vanuit UC-DHL-02 t/m 05) | FR-DHL-05, NFR-02, NFR-04; F19 |
| Verzendklare zending aanmelden («include» Aflevergegevens opvragen) | `POST /dhl/shipments`; F12, F13/F14 |
| Toegewezen transportactie opvolgen | F27/F33 |

Ophaling en aflevering zijn beide onderdeel van UC-DHL-02 (hoofdscenario H en alternatief A1). Een mislukte afleverpoging valt onder UC-DHL-04 en levert geen `Delivered` op.

## Implementatiestatus

De [DHL-service](../../../code/backend/dhl-service/README.md) (#207) biedt nu alleen `GET /health` en de tabel `shipments`. De use cases beschrijven gewenst gedrag; er is nog geen authenticatie, frontend of Control Tower-koppeling.

## Bewerken

Open `dhl.drawio` in diagrams.net of de draw.io-extensie voor VS Code. Exporteer na een wijziging opnieuw naar `dhl.png`.
