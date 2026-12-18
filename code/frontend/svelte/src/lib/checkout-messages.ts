export type CheckoutErrorKind =
	| 'magazijn_onbereikbaar'
	| 'printz_onbereikbaar'
	| 'voorraad_onbekend'
	| 'opslag_mislukt'
	| 'winkelwagen_leeg';

export function checkoutErrorMessage(kind: CheckoutErrorKind): string {
	switch (kind) {
		case 'magazijn_onbereikbaar':
			return 'We kunnen de voorraad nu niet controleren omdat het magazijn niet bereikbaar is. Je bestelling is niet geplaatst. Probeer het zo nog eens.';
		case 'printz_onbereikbaar':
			return 'De voorraad is gecontroleerd, maar Printz is nu niet bereikbaar. Het printverzoek is niet verstuurd. Probeer het later opnieuw.';
		case 'voorraad_onbekend':
			return 'We konden de voorraad voor dit product niet ophalen. Je bestelling is niet geplaatst. Probeer het later opnieuw.';
		case 'opslag_mislukt':
			return 'Je bestelling is verwerkt, maar opslaan lukte niet. Bewaar je ordernummer en probeer het later opnieuw.';
		case 'winkelwagen_leeg':
			return 'Je winkelwagen is leeg. Voeg eerst een product toe.';
	}
}

export function stockFailureMessage(status: number | null): string {
	if (status === null) return checkoutErrorMessage('magazijn_onbereikbaar');
	if (status === 404) return 'Dit product is niet bekend in de voorraad. Controleer je keuze of probeer later opnieuw.';
	return checkoutErrorMessage('voorraad_onbekend');
}

export function printFailureMessage(status: number | null, detail?: string): string {
	if (status === null) return checkoutErrorMessage('printz_onbereikbaar');
	return `Voorraad was ok, maar het printverzoek mislukte: ${detail ?? 'onbekende fout'}. Probeer het later opnieuw.`;
}
