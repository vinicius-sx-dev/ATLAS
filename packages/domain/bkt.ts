export type BktParameters = {
  initialMastery: number;
  learn: number;
  slip: number;
  guess: number;
};

function checkProbability(label: string, value: number): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${label} must be a probability`);
  }
}

export function observeBkt(
  current: number | null,
  correct: boolean,
  parameters: BktParameters,
): number {
  const { initialMastery, learn, slip, guess } = parameters;
  for (const [label, value] of Object.entries({ initialMastery, learn, slip, guess })) {
    checkProbability(label, value);
  }
  const prior = current ?? initialMastery;
  checkProbability("current", prior);
  const mastered = prior * (correct ? 1 - slip : slip);
  const unmastered = (1 - prior) * (correct ? guess : 1 - guess);
  const probabilityOfObservation = mastered + unmastered;
  if (probabilityOfObservation === 0) {
    throw new RangeError("Observation is impossible under the supplied BKT parameters");
  }
  const posterior = mastered / probabilityOfObservation;
  return posterior + (1 - posterior) * learn;
}
