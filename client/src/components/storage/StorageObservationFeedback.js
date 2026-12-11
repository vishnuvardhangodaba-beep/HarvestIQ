import { createElement, Fragment } from 'react';

export default function StorageObservationFeedback({ error, notice }) {
  return createElement(Fragment, null,
    error && createElement('div', { className: 'alert error observation-feedback', role: 'alert', 'aria-live': 'assertive' }, error),
    notice && createElement('div', { className: 'alert success observation-feedback', role: 'status', 'aria-live': 'polite' }, notice),
  );
}
