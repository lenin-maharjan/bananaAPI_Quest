// ====================================================
// File: public/js/eventBus.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Event-driven Pub/Sub decoupling architecture designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All event contracts and telemetry guards verified by the Author.
//
// External References & Documentation:
// - MDN EventTarget API: https://developer.mozilla.org/en-US/docs/Web/API/EventTarget
// - MDN CustomEvent API: https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent
// ====================================================

/**
 * Dedicated application EventTarget instance isolating domain events
 * from the global DOM window object.
 */
export const eventBus = new EventTarget();

/**
 * Returns true when developer debug telemetry is explicitly opted into
 * via `?debug=true` URL query parameter or `localStorage.banana_quest_debug === 'true'`.
 * @returns {boolean}
 */
export function isDebugTelemetryEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug') === 'true') return true;
  } catch (err) {
    // Gracefully handle non-browser or malformed location contexts
  }
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('banana_quest_debug') === 'true';
  } catch (err) {
    return false;
  }
}

/**
 * Publishes an application CustomEvent on the isolated eventBus.
 * Emits structured `[EventBus]` debug logs only when developer telemetry is enabled.
 * @param {string} eventName
 * @param {object} [detail={}]
 */
export function emitEvent(eventName, detail = {}) {
  const payload = detail && typeof detail === 'object' ? detail : { value: detail };

  if (isDebugTelemetryEnabled()) {
    console.debug('[EventBus]', {
      timestamp: new Date().toISOString(),
      event: eventName,
      detail: payload
    });
  }

  eventBus.dispatchEvent(new CustomEvent(eventName, { detail: payload }));
}

/**
 * Registers a listener on the isolated eventBus and returns an unsubscribe callback.
 * @param {string} eventName
 * @param {(event: CustomEvent) => void} handler
 * @returns {() => void}
 */
export function onEvent(eventName, handler) {
  eventBus.addEventListener(eventName, handler);
  return () => eventBus.removeEventListener(eventName, handler);
}
