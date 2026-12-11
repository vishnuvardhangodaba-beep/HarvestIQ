'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildLossAnalytics } = require('../../src/services/lossAnalytics');

const tomatoData = {
  batches: [{ _id: 'batch-1', crop: 'crop-1' }, { _id: 'batch-2', crop: 'crop-1' }],
  crops: [{ _id: 'crop-1', name: 'Tomato' }],
};

test('calculates weighted loss from summed quantities, not average assessment percentages', () => {
  const result = buildLossAnalytics({
    ...tomatoData,
    assessments: [
      { _id: 'a', batch: 'batch-1', startingQuantity: 100, spoiledQuantity: 10, quantityUnit: 'kg', recordedAt: '2026-12-01' },
      { _id: 'b', batch: 'batch-2', startingQuantity: 10, spoiledQuantity: 5, quantityUnit: 'KG', recordedAt: '2026-12-02' },
    ],
  });

  assert.equal(result.totalAssessments, 2);
  assert.equal(result.includedAssessmentCount, 2);
  assert.equal(result.totalsByUnit.length, 1);
  assert.equal(result.totalsByUnit[0].harvestedQuantity, 110);
  assert.equal(result.totalsByUnit[0].spoiledQuantity, 15);
  assert.equal(result.weightedLossPercentage, 13.64);
  assert.notEqual(result.weightedLossPercentage, 30);
  assert.equal(result.cropBreakdown[0].cropName, 'Tomato');
  assert.equal(result.cropBreakdown[0].assessmentCount, 2);
});

test('keeps unlike units separate instead of combining incomparable quantities', () => {
  const result = buildLossAnalytics({ assessments: [
    { startingQuantity: 20, spoiledQuantity: 2, quantityUnit: 'kg' },
    { startingQuantity: 10, spoiledQuantity: 5, quantityUnit: 'boxes' },
  ] });

  assert.equal(result.weightedLossPercentage, null);
  assert.deepEqual(result.totalsByUnit.map(({ unitKey, harvestedQuantity, spoiledQuantity, weightedLossPercentage }) => ({ unitKey, harvestedQuantity, spoiledQuantity, weightedLossPercentage })), [
    { unitKey: 'boxes', harvestedQuantity: 10, spoiledQuantity: 5, weightedLossPercentage: 50 },
    { unitKey: 'kg', harvestedQuantity: 20, spoiledQuantity: 2, weightedLossPercentage: 10 },
  ]);
});

test('excludes missing, non-finite, zero-denominator, negative, over-harvest, and unitless rows safely', () => {
  const result = buildLossAnalytics({ assessments: [
    { startingQuantity: 100, spoiledQuantity: 0, quantityUnit: 'kg' },
    { startingQuantity: 10, quantityUnit: 'kg' },
    { startingQuantity: 0, spoiledQuantity: 0, quantityUnit: 'kg' },
    { startingQuantity: -1, spoiledQuantity: 0, quantityUnit: 'kg' },
    { startingQuantity: 10, spoiledQuantity: -1, quantityUnit: 'kg' },
    { startingQuantity: 10, spoiledQuantity: 11, quantityUnit: 'kg' },
    { startingQuantity: Number.NaN, spoiledQuantity: 1, quantityUnit: 'kg' },
    { startingQuantity: 10, spoiledQuantity: 1, quantityUnit: ' ' },
  ] });

  assert.equal(result.totalAssessments, 8);
  assert.equal(result.includedAssessmentCount, 1);
  assert.equal(result.excludedAssessmentCount, 7);
  assert.equal(result.totalsByUnit[0].harvestedQuantity, 100);
  assert.equal(result.totalsByUnit[0].spoiledQuantity, 0);
  assert.equal(result.weightedLossPercentage, 0);
  assert.ok(Number.isFinite(result.weightedLossPercentage));
});

test('groups dated history chronologically and reports unidentified crop links', () => {
  const result = buildLossAnalytics({
    batches: [{ _id: 'batch-1', crop: 'missing-crop' }],
    assessments: [
      { batch: 'batch-1', startingQuantity: 10, spoiledQuantity: 2, quantityUnit: 'kg', recordedAt: '2026-12-02T00:00:00.000Z' },
      { batch: 'batch-1', startingQuantity: 20, spoiledQuantity: 1, quantityUnit: 'kg', recordedAt: '2026-12-01T00:00:00.000Z' },
      { batch: 'missing-batch', startingQuantity: 5, spoiledQuantity: 1, quantityUnit: 'kg', recordedAt: 'invalid-date' },
    ],
  });

  assert.equal(result.unclassifiedCropAssessmentCount, 3);
  assert.equal(result.undatedAssessmentCount, 1);
  assert.deepEqual(result.historyByUnit[0].points.map((point) => point.date), ['2026-12-01', '2026-12-02']);
  assert.deepEqual(result.historyByUnit[0].points.map((point) => point.weightedLossPercentage), [5, 20]);
  assert.deepEqual(result.cropBreakdown, []);
});
