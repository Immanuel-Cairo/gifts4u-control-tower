# UC-PRT-04 — Printopdracht uitvoeren tot Ready to Ship

Leidend: aangeleverde afbeelding 4 met ongewijzigde bewerkbare bron. Dekt FR-PRT-02, FR-PRT-03, FR-PRT-04 en FR-PRT-05 (MUST HAVE); opdrachtcontrole gebruikt FR-PRT-01.

![Use-case-specificatie Printz](usecase-printopdracht-uitvoeren.png)

[Bewerkbare bron](usecase-printopdracht-uitvoeren.drawio) · [Activity](../activity/printz.md) · [DFD](../dfd/printz.md) · [UCD](../ucd/printz.md) · [API v1](../api/printz.md)

Primair: Printz-medewerker met rol PRINTZ. Secundair: Control Tower (events/uitzonderingen, F18) en DHL / Transport (verzendopdracht, F12). Trigger: de medewerker wil een binnengekomen opdracht uitvoeren. Vooraf: ingelogd met PRINTZ; opdracht is RECEIVED; blanco product en ontwerpbestand zijn aanwezig bij Printz.

## Hoofdscenario

1. Open de lijst; toon RECEIVED-opdrachten met order-ID, SKU en ontwerp.
2. Selecteer de opdracht en controleer ontwerp en SKU.
3. Start printen. Controleer RECEIVED → PRINTING, leg printingStartedAt en historie vast en meld Printing met bron/tijd aan CT.
4. Print het item en meld printen klaar. Registreer QUALITY_CHECK met historie.
5. Controleer foto, tekst en product; keur de personalisatie goed.
6. Registreer READY_TO_SHIP met readyAt en historie. Meld Ready to Ship aan CT (F18) en verstuur de verzendklare opdracht met order-ID/aantallen aan DHL (F12).
7. Toon bevestiging en beëindig de uitvoering.

| Alternatief / fout | Gedrag |
| --- | --- |
| A1 Machinestoring | Medewerker geeft reden; registreer FAILED + historie en PRINT_FAILURE met order-ID/item-ID bij CT. Uitvoering eindigt; CT beslist over herdruk. |
| A2 Kwaliteit afgekeurd | Medewerker geeft reden; registreer FAILED + historie en QUALITY_REJECTED bij CT. Uitvoering eindigt. |
| E1 Statusstap overgeslagen | Weiger met foutmelding; lokale status blijft ongewijzigd. READY_TO_SHIP zonder QUALITY_CHECK is ongeldig. |
| E2 CT of DHL onbereikbaar | Bewaar status en uitgaand bericht, markeer overdracht als niet verstuurd/bevestigd, toon waarschuwing en probeer later opnieuw. |

Succes vereist READY_TO_SHIP, readyAt, complete historie en bevestigde ontvangst door CT én DHL. Bij uitval is alleen de lokale wijziging voltooid. Bij mislukte printuitvoering is status FAILED; CT-ontvangst van de uitzondering wordt afzonderlijk bevestigd. Iedere wijziging krijgt historie met tijdstip en JWT-medewerker. FAILED kan alleen vanuit PRINTING of QUALITY_CHECK. Geen automatische herdruk of terugkeer naar RECEIVED in v1.
