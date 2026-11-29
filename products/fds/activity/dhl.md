# Activitydiagram — DHL / Transport

Concept voor review · #187 / #180 · FR-DHL-01 t/m 05.

![UML-activitydiagram DHL / Transport](dhl.png)

[Bewerkbare draw.io-bron](dhl.drawio) · PNG-voorbeeld geëxporteerd uit dezelfde bron.

Dit is de persoonlijke DHL-oplevering: het organisatieproces van één zending, van verzendklare melding tot aflevering. Swimlanes tonen wie een actie uitvoert: Printz-service, Webshop-service, DHL-service en DHL-medewerker. De vormgeving volgt de organisatiekleuren van het bestaande [componentdiagram](../../../documents/Componentdiagram/compdiagramToverdjallas2.drawio).

## Verloop

1. Printz meldt een verzendklare opdracht (F12); DHL maakt de zending aan met het oorspronkelijke order-ID in fase *Ready to Ship*.
2. DHL vraagt minimale aflevergegevens op bij de Webshop (F14/F13). Een onbruikbaar adres wordt een uitzondering (FR-DHL-04).
3. De medewerker plant rit en capaciteit per datum. Een tekort wordt een capaciteitsuitzondering (FR-DHL-03).
4. Ophaling en aflevering worden met bewijs ingediend. De service controleert bevoegdheid, bewijs, statusvolgorde en event-ID. Bij een fout of conflict corrigeert de medewerker de invoer; de status blijft ongewijzigd (UC-DHL-02 E3/E4).
5. Status, event en uitgaande update worden atomair opgeslagen (*In Transit*, later *Delivered*) en via **Transportupdate delen** naar de Control Tower verstuurd.
6. Een nieuwe ETA wordt als schatting vastgelegd en gedeeld; de leverbelofte blijft staan (FR-DHL-05).
7. Een mislukte afleverpoging wordt een uitzondering. Elke uitzondering (verbinder **A**) bevat zending, reden, eigenaar en volgende actie, wordt gedeeld en via een toegewezen transportactie (F33/F27) opgevolgd. Daarna gaat het proces terug naar planning (verbinder **B**).

De aangeroepen activiteit **Transportupdate delen** (rechtsboven) volgt UC-DHL-02 H8–H10 en E6: versturen met event-ID, idempotente verwerking door de Control Tower en ontvangstbevestiging. Bij een time-out of afwijzing toont DHL een synchronisatieprobleem en verstuurt de update opnieuw met hetzelfde event-ID. Het aantal retries en de escalatie zijn nog open (O4).

## Implementatiestatus

De [DHL-service](../../../code/backend/dhl-service/README.md) (#207) biedt nu alleen `GET /health` en de tabel `shipments`, met de fasen `PENDING_PICKUP`, `IN_TRANSIT` en `DELIVERED`. `PENDING_PICKUP` komt overeen met *Ready to Ship* in het [DHL-contract](../api/dhl.openapi.json). Het diagram beschrijft gewenst gedrag en claimt geen volledige implementatie.

## Bewerken

Open `dhl.drawio` in diagrams.net of de draw.io-extensie voor VS Code. Exporteer na een wijziging opnieuw naar `dhl.png`.
