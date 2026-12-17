import test from 'node:test';
import assert from 'node:assert/strict';
import { friendlyOrderStatus } from './order-status.ts';

test('friendlyOrderStatus zet statussen om naar klantlabels', () => {
	assert.equal(friendlyOrderStatus('RECEIVED', ['RECEIVED']), 'Besteld');
	assert.equal(friendlyOrderStatus('RECEIVED', ['PRINT_REQUESTED']), 'In productie');
	assert.equal(friendlyOrderStatus('RECEIVED', ['READY_TO_SHIP']), 'Klaar voor verzending');
	assert.equal(friendlyOrderStatus('RECEIVED', ['SHIPPED']), 'Verzonden');
});
