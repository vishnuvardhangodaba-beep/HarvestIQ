const requiredFields = [
  ['batch', 'Harvest batch'],
  ['observedAt', 'Observation date and time'],
];
export const observationReadyNotice = 'New observation form ready. Choose a harvest batch and enter the observation date and time before saving.';

export function resetStorageObservationForm({ setEdit, setForm, setNotice, setError }) {
  setEdit(null);
  setForm({});
  setNotice(observationReadyNotice);
  setError('');
}

export function getMissingStorageObservationFields(values) {
  return requiredFields.filter(([key]) => !String(values?.[key] ?? '').trim()).map(([, label]) => label);
}

export function normalizeStorageObservation(values) {
  const payload = { ...values };
  for (const field of ['temperatureC', 'humidityPct', 'co2Ppm', 'lightLux']) {
    if (payload[field] === '') delete payload[field];
    else if (payload[field] !== undefined) payload[field] = Number(payload[field]);
  }
  if (!payload.source) delete payload.source;
  return payload;
}

export async function submitStorageObservation(values, createObservation, afterSave) {
  const missing = getMissingStorageObservationFields(values);
  if (missing.length) return { ok: false, missing };
  try {
    const response = await createObservation(normalizeStorageObservation(values));
    await afterSave?.(response);
    return { ok: true, response };
  } catch (error) {
    const issues = error.response?.data?.errors?.map((issue) => `${issue.field}: ${issue.message}`).join(' · ');
    const responseMessage = error.response?.data?.message;
    return {
      ok: false,
      error: issues || (responseMessage === 'Server error' ? 'The observation could not be saved because the API or database request failed. Check service status and retry.' : responseMessage) || (error.response ? error.message : 'Could not reach the API. Check that Express and MongoDB are running, then try again.'),
    };
  }
}
