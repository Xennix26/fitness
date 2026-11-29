export function buildSteps(ids, { work, rest, roundRest, rounds }) {
  const steps = [];
  for (let round = 1; round <= rounds; round++) {
    ids.forEach((id, index) => {
      if (index > 0) steps.push({ type: 'rest', id, round, index, seconds: rest });
      else if (round > 1) steps.push({ type: 'roundRest', id, round, index, seconds: roundRest });
      steps.push({ type: 'work', id, round, index, seconds: work });
    });
  }
  return steps;
}

export const totalSeconds = steps => steps.reduce((a, s) => a + s.seconds, 0);

// Zeit wird aus der verstrichenen Gesamtzeit berechnet, damit ein gesperrtes Handy den Timer nicht verfälscht.
export function currentPhase(steps, elapsedMs) {
  let t = elapsedMs;
  for (let i = 0; i < steps.length; i++) {
    const ms = steps[i].seconds * 1000;
    if (t < ms) return { stepIndex: i, remainingMs: ms - t, done: false };
    t -= ms;
  }
  return { stepIndex: steps.length - 1, remainingMs: 0, done: true };
}
