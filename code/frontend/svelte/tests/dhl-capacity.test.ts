import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planningCounts, capacityError } from '../src/lib/dhl-capacity.ts';

test('planning inputs require explicit whole counts, including a real zero', () => {
	assert.deepEqual(planningCounts('120', '100', '0'), { planned: 120, available: 100, version: 0 });
	assert.deepEqual(planningCounts('0', '0', '2'), { planned: 0, available: 0, version: 2 });
	for (const value of ['', '-1', '1.2', '1e2', '1000001', 'NaN'])
		assert.equal(planningCounts(value, '100', '0'), null);
});

test('concurrent changes require an explicit reload instead of an apparent successful save', () => {
	assert.match(capacityError(409), /Herlaad de datum/);
	assert.match(capacityError(403), /geen toegang/);
	assert.match(capacityError(503), /tijdelijk niet beschikbaar/);
});
