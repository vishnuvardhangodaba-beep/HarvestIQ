'use strict';

function evaluateThresholdAlerts(observations, threshold) {
  if (!threshold) return [];
  const definitions = [
    ['temperatureC', 'temperatureMinC', 'temperatureMaxC', '°C'],
    ['humidityPct', 'humidityMinPct', 'humidityMaxPct', '%'],
  ];
  const alerts = [];
  for (const observation of observations || []) {
    const observedAt = new Date(observation.observedAt);
    if (Number.isNaN(observedAt.getTime())) continue;
    for (const [field, minField, maxField, unit] of definitions) {
      const value = Number(observation[field]);
      if (observation[field] == null || !Number.isFinite(value)) continue;
      const min = threshold[minField];
      const max = threshold[maxField];
      let direction;
      let bound;
      if (min != null && value < min) { direction = 'below'; bound = min; }
      else if (max != null && value > max) { direction = 'above'; bound = max; }
      if (!direction) continue;
      alerts.push({
        id: `${observation._id || observedAt.toISOString()}:${field}:${direction}`,
        type: 'rule-based',
        severity: 'warning',
        field,
        direction,
        value,
        bound,
        unit,
        observedAt: observedAt.toISOString(),
        source: observation.source || 'manual',
        message: `${field === 'temperatureC' ? 'Temperature' : 'Humidity'} is ${direction} the user-configured range (${value}${unit}; configured bound ${bound}${unit}).`,
      });
    }
  }
  return alerts;
}

module.exports = { evaluateThresholdAlerts };
