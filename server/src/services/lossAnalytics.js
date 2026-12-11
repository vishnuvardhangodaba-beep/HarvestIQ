'use strict';

function finiteNumber(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function idOf(value) {
  return value == null ? '' : String(value);
}

function validDateKey(value) {
  if (value == null || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function percentage(spoiled, harvested) {
  return harvested > 0 ? Number((spoiled / harvested * 100).toFixed(2)) : null;
}

function buildLossAnalytics({ assessments = [], batches = [], crops = [] } = {}) {
  const documents = Array.isArray(assessments) ? assessments : [];
  const batchById = new Map((Array.isArray(batches) ? batches : []).map((batch) => [idOf(batch._id), batch]));
  const cropById = new Map((Array.isArray(crops) ? crops : []).map((crop) => [idOf(crop._id), crop]));
  const units = new Map();
  const cropsByUnit = new Map();
  const historyByUnit = new Map();
  let includedAssessmentCount = 0;
  let unclassifiedCropAssessmentCount = 0;
  let undatedAssessmentCount = 0;

  for (const assessment of documents) {
    const harvested = finiteNumber(assessment?.startingQuantity);
    const spoiled = finiteNumber(assessment?.spoiledQuantity);
    const unit = typeof assessment?.quantityUnit === 'string' ? assessment.quantityUnit.trim() : '';
    const unitKey = unit.toLowerCase();
    if (harvested == null || harvested <= 0 || spoiled == null || spoiled < 0 || spoiled > harvested || !unitKey) continue;

    includedAssessmentCount += 1;
    let unitTotals = units.get(unitKey);
    if (!unitTotals) {
      unitTotals = { unit: unit, unitKey, harvestedQuantity: 0, spoiledQuantity: 0, assessmentCount: 0 };
      units.set(unitKey, unitTotals);
    }
    unitTotals.harvestedQuantity += harvested;
    unitTotals.spoiledQuantity += spoiled;
    unitTotals.assessmentCount += 1;

    const batch = batchById.get(idOf(assessment?.batch));
    const crop = batch ? cropById.get(idOf(batch.crop)) : null;
    const cropName = typeof crop?.name === 'string' ? crop.name.trim() : '';
    if (cropName) {
      const cropKey = `${idOf(crop._id)}:${unitKey}`;
      let cropTotals = cropsByUnit.get(cropKey);
      if (!cropTotals) {
        cropTotals = { cropId: idOf(crop._id), cropName, unit: unitTotals.unit, unitKey, harvestedQuantity: 0, spoiledQuantity: 0, assessmentCount: 0 };
        cropsByUnit.set(cropKey, cropTotals);
      }
      cropTotals.harvestedQuantity += harvested;
      cropTotals.spoiledQuantity += spoiled;
      cropTotals.assessmentCount += 1;
    } else {
      unclassifiedCropAssessmentCount += 1;
    }

    const dateKey = validDateKey(assessment.recordedAt);
    if (!dateKey) {
      undatedAssessmentCount += 1;
      continue;
    }
    let unitHistory = historyByUnit.get(unitKey);
    if (!unitHistory) {
      unitHistory = { unit: unitTotals.unit, unitKey, dates: new Map() };
      historyByUnit.set(unitKey, unitHistory);
    }
    let point = unitHistory.dates.get(dateKey);
    if (!point) {
      point = { date: dateKey, harvestedQuantity: 0, spoiledQuantity: 0, assessmentCount: 0 };
      unitHistory.dates.set(dateKey, point);
    }
    point.harvestedQuantity += harvested;
    point.spoiledQuantity += spoiled;
    point.assessmentCount += 1;
  }

  const totalsByUnit = [...units.values()]
    .sort((a, b) => a.unitKey.localeCompare(b.unitKey))
    .map((item) => ({ ...item, weightedLossPercentage: percentage(item.spoiledQuantity, item.harvestedQuantity) }));
  const cropBreakdown = [...cropsByUnit.values()]
    .sort((a, b) => a.cropName.localeCompare(b.cropName) || a.unitKey.localeCompare(b.unitKey))
    .map((item) => ({ ...item, weightedLossPercentage: percentage(item.spoiledQuantity, item.harvestedQuantity) }));
  const datedHistory = [...historyByUnit.values()]
    .sort((a, b) => a.unitKey.localeCompare(b.unitKey))
    .map(({ unit, unitKey, dates }) => ({
      unit,
      unitKey,
      points: [...dates.values()].sort((a, b) => a.date.localeCompare(b.date))
        .map((point) => ({ ...point, weightedLossPercentage: percentage(point.spoiledQuantity, point.harvestedQuantity) })),
    }));

  return {
    totalAssessments: documents.length,
    includedAssessmentCount,
    excludedAssessmentCount: documents.length - includedAssessmentCount,
    unclassifiedCropAssessmentCount,
    undatedAssessmentCount,
    totalsByUnit,
    weightedLossPercentage: totalsByUnit.length === 1 ? totalsByUnit[0].weightedLossPercentage : null,
    cropBreakdown,
    historyByUnit: datedHistory,
  };
}

module.exports = { buildLossAnalytics };
