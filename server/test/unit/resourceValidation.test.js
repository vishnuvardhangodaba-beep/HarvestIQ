'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { schemas } = require('../../src/routes/resourceRoutes');

const price = (overrides = {}) => ({ market: 'Mandi', date: '2026-12-11', modalPrice: '100', unit: 'source scale', minPrice: '80', maxPrice: '120', ...overrides });

test('optional blank numeric inputs stay absent instead of becoming zero', () => {
  const parsed = schemas.storage.safeParse({ batch: '6b17c28b235e8d1f9f55c63a', observedAt: '2026-12-11T10:00:00Z', temperatureC: '', humidityPct: '', co2Ppm: '', lightLux: '' });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.temperatureC, undefined);
  assert.equal(parsed.data.humidityPct, undefined);
  assert.equal(parsed.data.co2Ppm, undefined);
  assert.equal(parsed.data.lightLux, undefined);
});

test('optional market min/max remain absent and modal price must be supplied', () => {
  const parsed = schemas.prices.safeParse(price({ minPrice: '', maxPrice: '' }));
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.minPrice, undefined);
  assert.equal(parsed.data.maxPrice, undefined);
  assert.equal(schemas.prices.safeParse(price({ modalPrice: '' })).success, false);
});

test('market prices enforce min <= modal <= max without rejecting numeric-string form values', () => {
  assert.equal(schemas.prices.safeParse(price()).success, true);
  assert.equal(schemas.prices.safeParse(price({ minPrice: '101' })).success, false);
  assert.equal(schemas.prices.safeParse(price({ maxPrice: '99' })).success, false);
  assert.equal(schemas.prices.safeParse(price({ minPrice: '130', maxPrice: '120' })).success, false);
});
