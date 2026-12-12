import * as CrComLib from '@crestron/ch5-crcomlib';

const crLib = CrComLib.CrComLib || CrComLib.default || CrComLib;
const SELECTORS = '[data-digital-out],[data-digital-in],[data-analog-out],[data-analog-in],[data-serial-out],[data-serial-in]';
const bound = new WeakMap();
const lastSent = new WeakMap();
let observer;
let initialized = false;
let debugEnabled = false;
let connectionTimer;
const connectionCallbacks = new Set();
const toggleStates = new WeakMap();

function log(level, ...args) {
  if (level === 'error' || debugEnabled) console[level === 'warn' ? 'warn' : level === 'error' ? 'error' : 'info']('[crestron-chd]', ...args);
}
function ready() {
  return !!crLib && typeof crLib.publishEvent === 'function' && typeof crLib.subscribeState === 'function';
}
function contractOf(el) { return el?.closest?.('[data-contract-name][data-contract-id]') || null; }
function folderOf(contract) {
  let node = contract;
  while (node) {
    const value = node.getAttribute?.('data-folder-name');
    if (value?.trim()) return value.trim();
    node = node.parentElement;
  }
  return 'Root';
}
export function resolveSignalPath(element, signal) {
  const contract = contractOf(element);
  const name = contract?.getAttribute('data-contract-name')?.trim().replace(/\s+/g, '');
  const cue = String(signal ?? '').trim();
  if (!contract || !name || !cue) return null;
  const folder = folderOf(contract);
  return folder && folder !== 'Root' ? `${folder}.${name}.${cue}` : `${name}.${cue}`;
}
function publish(type, path, value, element, force = false) {
  if (!ready() || !path) { log('warn', 'Cannot publish; CrComLib is not ready or signal path is missing:', path); return false; }
  const previous = lastSent.get(element);
  const key = `${type}:${path}`;
  if (!force && previous?.key === key && Object.is(previous.value, value)) return true;
  try {
    crLib.publishEvent(type, path, value);
    lastSent.set(element, { key, value });
    log('debug', 'publish', type, path, value);
    return true;
  } catch (error) { log('error', 'publishEvent failed', path, error); return false; }
}
function subscribe(type, path, callback) {
  if (!ready() || !path) return false;
  try { crLib.subscribeState(type, path, value => { log('debug', 'feedback', type, path, value); callback(value); }); return true; }
  catch (error) { log('error', 'subscribeState failed', path, error); return false; }
}
function isTrue(value) { return value === true || value === 1 || value === '1'; }
function debounceMs(el) { const n = Number(el.getAttribute('data-debounce') || 0); return Number.isFinite(n) ? Math.max(0, Math.min(n, 10000)) : 0; }
function throttled(el, action) {
  const wait = debounceMs(el);
  const state = bound.get(el) || {};
  const now = Date.now();
  if (wait && state.lastAction && now - state.lastAction < wait) return;
  state.lastAction = now; bound.set(el, state); action();
}
function bindDigitalOut(el) {
  const signal = el.getAttribute('data-digital-out')?.trim();
  if (!signal) return;
  const mode = (el.getAttribute('data-mode') || 'momentary').toLowerCase();
  const path = resolveSignalPath(el, signal);
  if (mode === 'toggle') {
    let current = toggleStates.get(el) ?? false;
    const click = () => throttled(el, () => { current = !current; toggleStates.set(el, current); publish('b', path, current, el, true); el.setAttribute('aria-pressed', String(current)); el.classList.toggle('active', current); });
    el.addEventListener('click', click);
    return () => el.removeEventListener('click', click);
  }
  let pointerDown = false, keyDown = false;
  const send = state => throttled(el, () => publish('b', path, state, el, true));
  const down = e => { if (e.button !== undefined && e.button !== 0) return; pointerDown = true; send(true); };
  const up = () => { if (pointerDown) { pointerDown = false; if (!keyDown) send(false); } };
  const keydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); keyDown = true; send(true); } };
  const keyup = e => { if (e.key === 'Enter' || e.key === ' ') { keyDown = false; if (!pointerDown) send(false); } };
  el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  el.addEventListener('keydown', keydown); el.addEventListener('keyup', keyup); el.addEventListener('blur', up);
  return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up); el.removeEventListener('keydown', keydown); el.removeEventListener('keyup', keyup); el.removeEventListener('blur', up); };
}
function bindDigitalIn(el) {
  const signal = el.getAttribute('data-digital-in')?.trim(); const path = resolveSignalPath(el, signal);
  if (!path) return;
  return subscribe('b', path, value => {
    const active = isTrue(value);
    toggleStates.set(el, active);
    if (el.matches('input[type="checkbox"],input[type="radio"]')) el.checked = active;
    el.classList.toggle('active', active); el.classList.toggle('selected', active); el.classList.toggle('on', active);
    el.setAttribute('aria-pressed', String(active)); el.setAttribute('aria-checked', String(active));
    el.dispatchEvent(new CustomEvent('chd:feedback', { detail: { type: 'boolean', path, value: active } }));
  });
}
function rawFromUi(el, value) {
  const uiMin = Number(el.min || 0), uiMax = Number(el.max || 65535);
  const rawMin = Number(el.getAttribute('data-analog-min') ?? 0), rawMax = Number(el.getAttribute('data-analog-max') ?? 65535);
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || uiMax === uiMin) return null;
  return Math.round(rawMin + ((numeric - uiMin) / (uiMax - uiMin)) * (rawMax - rawMin));
}
function uiFromRaw(el, value) {
  const rawMin = Number(el.getAttribute('data-analog-min') ?? 0), rawMax = Number(el.getAttribute('data-analog-max') ?? 65535);
  const uiMin = Number(el.min || 0), uiMax = Number(el.max || 65535);
  const raw = Number(value);
  if (!Number.isFinite(raw) || rawMax === rawMin) return null;
  return uiMin + ((raw - rawMin) / (rawMax - rawMin)) * (uiMax - uiMin);
}
function matchingDisplays(el, signal) {
  const contract = contractOf(el); if (!contract) return [];
  return [...contract.querySelectorAll('[data-display-for]')].filter(x => x.getAttribute('data-display-for') === signal);
}
function formatFeedback(el, raw, uiValue) {
  const scale = (el.getAttribute('data-display-scale') || 'raw').toLowerCase();
  if (scale === 'percentage') {
    const min = Number(el.getAttribute('data-analog-min') ?? 0), max = Number(el.getAttribute('data-analog-max') ?? 65535);
    const pct = max === min ? 0 : Math.round(((raw - min) / (max - min)) * 100);
    return `${pct}%`;
  }
  if (scale === 'engineering') {
    const min = Number(el.getAttribute('data-analog-min') ?? 0), max = Number(el.getAttribute('data-analog-max') ?? 65535);
    const outMin = Number(el.getAttribute('data-display-min') ?? 0), outMax = Number(el.getAttribute('data-display-max') ?? 100);
    const value = max === min ? outMin : outMin + ((raw - min) / (max - min)) * (outMax - outMin);
    const decimals = Math.max(0, Math.min(6, Number(el.getAttribute('data-display-decimals') ?? 1)));
    return `${value.toFixed(decimals)}${el.getAttribute('data-display-unit') || ''}`;
  }
  return String(Math.round(raw));
}
function bindAnalogOut(el) {
  const signal = el.getAttribute('data-analog-out')?.trim(); const path = resolveSignalPath(el, signal);
  if (!path) return;
  const send = () => { const raw = rawFromUi(el, el.value); if (raw !== null) throttled(el, () => publish('n', path, raw, el)); };
  el.addEventListener('input', send); el.addEventListener('change', send);
  return () => { el.removeEventListener('input', send); el.removeEventListener('change', send); };
}
function bindAnalogIn(el) {
  const signal = el.getAttribute('data-analog-in')?.trim(); const path = resolveSignalPath(el, signal);
  if (!path) return;
  return subscribe('n', path, value => {
    const raw = Number(value); if (!Number.isFinite(raw)) return;
    const ui = uiFromRaw(el, raw);
    if (el.matches('input,textarea,select')) { if (ui !== null) el.value = String(ui); }
    else el.textContent = String(raw);
    el.setAttribute('data-feedback-value', String(raw)); el.setAttribute('aria-valuenow', String(raw));
    for (const display of matchingDisplays(el, signal)) display.textContent = formatFeedback(el, raw, ui);
    el.dispatchEvent(new CustomEvent('chd:feedback', { detail: { type: 'number', path, value: raw, uiValue: ui } }));
  });
}
function bindSerialOut(el) {
  const signal = el.getAttribute('data-serial-out')?.trim(); const path = resolveSignalPath(el, signal);
  if (!path) return;
  let timer;
  const send = () => { const value = 'value' in el ? el.value : el.textContent; clearTimeout(timer); timer = setTimeout(() => publish('s', path, String(value ?? ''), el), debounceMs(el)); };
  el.addEventListener('input', send); el.addEventListener('change', send);
  return () => { clearTimeout(timer); el.removeEventListener('input', send); el.removeEventListener('change', send); };
}
function bindSerialIn(el) {
  const signal = el.getAttribute('data-serial-in')?.trim(); const path = resolveSignalPath(el, signal);
  if (!path) return;
  return subscribe('s', path, value => {
    const text = value == null ? '' : String(value);
    if ('value' in el) el.value = text; else el.textContent = text;
    el.dispatchEvent(new CustomEvent('chd:feedback', { detail: { type: 'string', path, value: text } }));
  });
}
function bindElement(el) {
  if (!el || el.nodeType !== 1) return;
  const current = bound.get(el) || {};
  for (const [attr, key, fn] of [
    ['data-digital-out','digitalOut',bindDigitalOut], ['data-digital-in','digitalIn',bindDigitalIn],
    ['data-analog-out','analogOut',bindAnalogOut], ['data-analog-in','analogIn',bindAnalogIn],
    ['data-serial-out','serialOut',bindSerialOut], ['data-serial-in','serialIn',bindSerialIn]
  ]) {
    if (el.hasAttribute(attr) && !current[key]) { const cleanup = fn(el); current[key] = cleanup || true; }
  }
  bound.set(el, current);
}
function scan(root = document) {
  if (root.nodeType === 1) bindElement(root);
  root.querySelectorAll?.(SELECTORS).forEach(bindElement);
}
function startObserver() {
  if (observer || !document.documentElement || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => { if (node.nodeType === 1) scan(node); })));
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

/** Configure diagnostics and optional application heartbeat monitoring. */
export function configure(options = {}) {
  debugEnabled = Boolean(options.debug);
  if (typeof options.onConnectionChange === 'function') connectionCallbacks.add(options.onConnectionChange);
  if (options.heartbeatSignal && Number(options.timeoutMs) > 0) {
    const path = String(options.heartbeatSignal);
    let lastSeen = Date.now();
    subscribe('b', path, () => { lastSeen = Date.now(); setConnection(true); });
    clearInterval(connectionTimer);
    connectionTimer = setInterval(() => setConnection(Date.now() - lastSeen <= Number(options.timeoutMs)), Math.max(250, Number(options.pollMs) || 1000));
  }
  return diagnostics();
}
function setConnection(online) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('chd:connection', { detail: { online } }));
  connectionCallbacks.forEach(callback => { try { callback(online); } catch (e) { log('error', 'connection callback failed', e); } });
}
export function diagnostics() {
  return { initialized, libraryReady: ready(), observerActive: Boolean(observer), version: '2.0.0' };
}
export function initUniversalBinder(options = {}) {
  if (typeof document === 'undefined') return diagnostics();
  if (initialized) { if (options.debug !== undefined) debugEnabled = Boolean(options.debug); return diagnostics(); }
  if (options.debug !== undefined) debugEnabled = Boolean(options.debug);
  if (!ready()) { log('error', 'CrComLib is not ready. Ensure @crestron/ch5-crcomlib is loaded before initializing the binder.'); return diagnostics(); }
  if (typeof window !== 'undefined') {
    window.CrComLib = crLib; window.crcomlib = crLib;
    const bridge = ['bridgeReceiveIntegerFromNative','bridgeReceiveBooleanFromNative','bridgeReceiveStringFromNative','bridgeReceiveObjectFromNative'];
    for (const method of bridge) if (typeof window[method] !== 'function' && typeof crLib[method] === 'function') window[method] = (...args) => crLib[method](...args);
    window.CrestronCHD = { configure, diagnostics, resolveSignalPath };
  }
  scan(); startObserver(); initialized = true;
  log('info', 'Universal binder initialized.', diagnostics());
  return diagnostics();
}
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initUniversalBinder(), { once: true });
  else initUniversalBinder();
}
export default initUniversalBinder;
