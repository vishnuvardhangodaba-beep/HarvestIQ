import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorageObservationFeedback from '../src/components/storage/StorageObservationFeedback.js';

test('Add observation confirmation is rendered in visible, accessible feedback markup', () => {
  const html = renderToStaticMarkup(createElement(StorageObservationFeedback, { notice: 'New observation form ready.', error: '' }));
  assert.match(html, /class="alert success observation-feedback"/);
  assert.match(html, /role="status"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /New observation form ready\./);
});

test('empty submission validation is rendered next to the observation form as an alert', () => {
  const html = renderToStaticMarkup(createElement(StorageObservationFeedback, { notice: '', error: 'Please complete the required fields: Harvest batch and Observation date and time.' }));
  assert.match(html, /class="alert error observation-feedback"/);
  assert.match(html, /role="alert"/);
  assert.match(html, /aria-live="assertive"/);
  assert.match(html, /Harvest batch and Observation date and time/);
});
