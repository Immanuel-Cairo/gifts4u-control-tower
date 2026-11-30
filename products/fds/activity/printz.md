# Activitydiagram — Printz / Bedrukking

Concept voor review · #187 / #180 · FR-PRT-01 t/m 05.

## Aangeleverde referentie

![Printopdracht uitvoeren](activity-printopdracht-uitvoeren.png)

[Bewerkbare referentie](activity-printopdracht-uitvoeren.drawio) · [UC-PRT-04](../use-cases/printz.md) · [Printz API v1](../api/printz.md)

## Organisatieoverzicht

![Organisatieproces Printz / Bedrukking](printz.png)

[Bewerkbare draw.io-bron](printz.drawio)

Het overzicht volgt dezelfde statussen en foutpaden als de referentie. FAILED beëindigt de uitvoering; een herdruk vereist een vervolgbesluit van Control Tower. Een ontbrekende API-bevestiging draait de lokale wijziging niet terug en is geen succesvolle ketenafronding.

Dit diagram toont het organisatieproces van invoer tot verwerking, uitzonderingen en terugkoppeling. Het is geen Level 1/2 DFD en geen diagram van uitsluitend één use case. De start/eindknooppunten begrenzen één procescyclus; volgende orders, aankomsten of herstelacties starten een nieuwe cyclus. De weergegeven fout- en herstelroutes beschrijven gewenst gedrag, geen claim van volledige implementatie.
