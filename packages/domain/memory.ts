import { createEmptyCard, default_w, fsrs, Rating, type CardInput, type Grade } from "ts-fsrs";

export const memoryPolicyVersion = "fsrs6-ts5.4.2-atlas1";
export type MemoryRating = "again" | "hard" | "good" | "easy";
export type MemoryCard = CardInput;

const grades: Record<MemoryRating, Grade> = {
  again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy,
};

export function scheduleMemoryReview(
  previous: CardInput | null,
  rating: MemoryRating,
  now: Date,
  desiredRetention = 0.9,
) {
  if (!Number.isFinite(now.getTime())) throw new RangeError("Review timestamp is invalid");
  if (!Number.isFinite(desiredRetention) || desiredRetention < 0.7 || desiredRetention > 0.97) {
    throw new RangeError("Desired retention must be between 0.70 and 0.97");
  }
  if (previous?.last_review != null && new Date(previous.last_review).getTime() >= now.getTime()) {
    throw new RangeError("Review must follow the previous review");
  }
  const grade = grades[rating];
  if (!Object.hasOwn(grades, rating)) throw new RangeError("Invalid review rating");
  const scheduler = fsrs({
    w: default_w,
    request_retention: desiredRetention,
    enable_fuzz: false,
    enable_short_term: false,
    maximum_interval: 36500,
  });
  const result = scheduler.next(previous ?? createEmptyCard(now), now, grade);
  return { ...result, policyVersion: memoryPolicyVersion, desiredRetention };
}
