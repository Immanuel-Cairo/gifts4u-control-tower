import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutErrorMessage, printFailureMessage, stockFailureMessage } from './checkout-messages.ts';

test('stockFailureMessage onderscheidt onbereikbaar en onbekend product', () => {
	assert.match(stockFailureMessage(null), /magazijn niet bereikbaar/i);
	assert.match(stockFailureMessage(404), /niet bekend/i);
	assert.match(stockFailureMessage(500), /niet ophalen/i);
});

test('printFailureMessage geeft nette melding bij onbereikbare printz', () => {
	assert.match(printFailureMessage(null), /Printz is nu niet bereikbaar/i);
	assert.match(printFailureMessage(500, 'kapot'), /printverzoek mislukte/i);
});

test('checkoutErrorMessage voor opslagfout bevat ordernummer-tip', () => {
	assert.match(checkoutErrorMessage('opslag_mislukt'), /Bewaar je ordernummer/i);
});
