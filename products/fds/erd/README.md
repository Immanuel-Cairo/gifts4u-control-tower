# Eén logisch systeem-ERD

Concept voor review · #188 / #180. Keuze: één logisch ketenmodel, zodat gedeelde identifiers en eigenaarschap zichtbaar zijn. Dit voldoet aan de optie ‘één ERD voor het hele logische systeem’; het schrijft geen gedeelde productiedatabase voor.

![Logisch ERD](system.png)

[Bewerkbare draw.io-bron](system.drawio) · [Bestaand ERD](../../../documents/ERD/gifts4u-erd.svg)

Het bestaande model bevat User, Order, Item, BlankProduct, ImportShipment(Line), ItemStatusHistory, Shipment, Exception, PrintJob en PrintJobStatusHistory. Item en BlankProduct blijven herkenbaar als Item / OrderLine en SKU. PrintJobStatusHistory blijft een afzonderlijke historie volgens het aangeleverde Printz-contract; integratie-events vervangen die historie niet. Reservering, ontvangstidentiteit, bewijs, getroffen orders en besluit/actie zijn expliciet. Dit is een logisch ontwerp; bestaande gegevens worden niet gemigreerd of verwijderd.

## Eigenaarschap en regels

- Webshop bezit order, items, adres en ontwerpversie. De klantcommunicatiemodule en het communicatielog horen bij Control Tower. DHL ontvangt alleen logistieke gegevens, geen ontwerpbestand.
- Import bezit partijen en hun verwachte aankomst; magazijn bezit fysieke voorraad, ontvangst en reserveringen. Een partij kan meerdere SKU-regels hebben, elk met nul of meer gedeeltelijke ontvangsten.
- Beschikbaar = fysiek minus actieve reserveringen; beide zijn niet-negatief. Reserveren moet transactioneel gebeuren. Een receipt-ID verhoogt voorraad maximaal eenmaal.
- Printz bezit printopdrachten en statushistorie. PrintJob.id is de jobId in het DHL-bericht; itemId is uniek (tweede opdracht voor hetzelfde item geeft 409). designUrl verwijst naar het goedgekeurde ontwerp. Het v1-contract biedt geen automatische herdruk of heropenroute. CT beslist over vervolgwerk; een nieuw item of een expliciete toekomstige contractuitbreiding is nodig voor een nieuwe opdracht. quantity komt uit de order-/overdrachtcontext en is geen extra PrintJob-v1-veld.
- DHL bezit zending, vervoersstatus, ETA en bewijs voor Hongkong → magazijn (INT), magazijn → Printz (NL) en Printz → klant (NL). De importleg verwijst naar lotId; binnenlandse legs naar orderId. Eén order kan meerdere zendingen hebben. Delivered vereist geldig bewijs voor dezelfde zending.
- Een Event heeft de samengestelde identiteit (source, eventId) en onveranderlijke inhoud. De bron bezit het feit, de Control Tower een ontvangen projectie. Partij-/voorraad-events hoeven geen order-ID te hebben. aggregateType/aggregateId vormen een getypeerde logische verwijzing, geen SQL-FK naar meerdere tabellen.
- Exception en bevestigde keten-/transportstatus zijn onafhankelijk. Een Printz-failure wijzigt wel de lokale PrintJob.status naar FAILED en voegt historie toe. AffectedOrder legt de veel-op-veel-relatie tussen uitzonderingen en orders vast. Een exception zonder bekende orderimpact kan nog geen AffectedOrder-rijen hebben.
- Een besluit kan meerdere acties hebben. decidedBy is de bevoegde beslisser; recordedBy is de ingelogde beheerder. deadline en eigenaar zijn per actie vastgelegd.
- Technische outbox, delivery attempts, credentials en authenticatietabellen zijn implementatiedetails. De bestaande User uit het eerdere ERD valt onder de auth-service; userId wordt logisch gerefereerd. Retentie en persoonsgegevensbeleid zijn nog teamkeuzes.

## Niet geïmplementeerd door dit diagram

De PoC heeft alleen orders, uitgaande events en Control Tower-projecties. De andere entiteiten zijn nog geen gerealiseerde services. Teamreview moet onder meer split shipments, gedeelde ontwerpversies, voorraadcompensatie en correcties op gebeurtenissen bevestigen.
