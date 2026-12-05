const KEY = 'fba.v1';

export const DEFAULTS = level => ({ lang: 'de', goal: 'fit', level, work: 60, rest: 20, roundRest: 60, count: level === 1 ? 4 : 6, rounds: 3 });

export const LIMITS = { count: [3, 8, 1], rounds: [1, 3, 1], work: [15, 120, 5], rest: [5, 60, 5], roundRest: [15, 180, 5], level: [1, 3, 1] };

export function clamp(s) {
  const out = { ...s };
  for (const [k, [min, max, step]] of Object.entries(LIMITS)) {
    const n = Math.round((Number(out[k]) || min) / step) * step;
    out[k] = Math.min(max, Math.max(min, n));
  }
  return out;
}

const empty = () => ({ settings: null, trainedDays: [], completedSinceSuggestion: 0 });

// Speicher kann fehlen, gesperrt oder kaputt sein (privates Fenster, gelöschte Daten): dann Ersteinrichtung.
export function load(store) {
  try {
    const raw = JSON.parse((store ?? globalThis.localStorage).getItem(KEY)); // Getter kann bei gesperrtem Speicher werfen
    if (!raw || typeof raw !== 'object') return empty();
    const settings = raw.settings && typeof raw.settings === 'object'
      ? clamp({ ...DEFAULTS(Number(raw.settings.level) || 2), ...raw.settings }) : null;
    const trainedDays = Array.isArray(raw.trainedDays) ? [...new Set(raw.trainedDays.filter(d => /^\d{4}-\d\d-\d\d$/.test(d)))].sort() : [];
    return { settings, trainedDays, completedSinceSuggestion: Number(raw.completedSinceSuggestion) || 0 };
  } catch { return empty(); }
}

export function save(state, store) {
  try {
    (store ?? globalThis.localStorage).setItem(KEY, JSON.stringify({ ...state, trainedDays: [...new Set(state.trainedDays)].sort() }));
  } catch { /* Speicher nicht verfügbar: App läuft weiter, merkt sich aber nichts */ }
}

export function reset(store) {
  try { (store ?? globalThis.localStorage).removeItem(KEY); } catch { /* egal */ }
}

// Sicherung: dieselbe Form wie im Speicher, damit load() die Datei prüfen kann.
export const exportText = state => JSON.stringify({ ...state, trainedDays: [...new Set(state.trainedDays)].sort() }, null, 1);

// Geladene Tage kommen zu den vorhandenen dazu, nichts geht verloren. Einstellungen nur, wenn noch keine da sind.
export function mergeBackup(state, text) {
  const raw = JSON.parse(text); // wirft bei kaputter Datei
  if (!raw || !Array.isArray(raw.trainedDays)) throw new Error('keine Sicherung von Fitness by Angie');
  const got = load({ getItem: () => text });
  const trainedDays = [...new Set([...state.trainedDays, ...got.trainedDays])].sort();
  return { state: { ...state, settings: state.settings ?? got.settings, trainedDays }, added: trainedDays.length - state.trainedDays.length };
}
