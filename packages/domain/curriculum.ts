export type CurriculumTopic = {
  id: string;
  prerequisiteIds: readonly string[];
};

export class CurriculumError extends Error {
  readonly code: "OUTSIDE_MATRIX" | "DUPLICATE_TOPIC" | "PREREQUISITE_CYCLE";

  constructor(code: CurriculumError["code"], id: string) {
    super(`${code}: ${id}`);
    this.code = code;
  }
}

export function orderCurriculum(topics: readonly CurriculumTopic[], selectedIds: readonly string[]): string[] {
  const byId = new Map<string, CurriculumTopic>();
  for (const topic of topics) {
    if (byId.has(topic.id)) throw new CurriculumError("DUPLICATE_TOPIC", topic.id);
    byId.set(topic.id, topic);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const ordered: string[] = [];

  function visit(id: string): void {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new CurriculumError("PREREQUISITE_CYCLE", id);
    const topic = byId.get(id);
    if (!topic) throw new CurriculumError("OUTSIDE_MATRIX", id);
    visiting.add(id);
    for (const prerequisite of topic.prerequisiteIds) visit(prerequisite);
    visiting.delete(id);
    visited.add(id);
    ordered.push(id);
  }

  for (const id of selectedIds) visit(id);
  return ordered;
}
