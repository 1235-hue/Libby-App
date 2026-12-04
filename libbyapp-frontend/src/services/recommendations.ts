import type { Publication } from "../types";

export interface RecommendationSignals {
  interests: string[];
  savedIds: string[];
  followedAuthorIds: string[];
  readingIds: string[];
  completedIds?: string[];
  preferredLanguages?: string[];
  likedCategories?: string[];
  dislikedCategories?: string[];
  limit?: number;
}

export function recommendPublications(
  items: Publication[],
  signals: RecommendationSignals,
): Publication[] {
  const byId = new Map(items.map((item) => [item.id, item] as const));
  const affinity = new Map<string, number>();
  const saved = signals.savedIds.map((id) => byId.get(id)).filter((item): item is Publication => Boolean(item));
  const read = signals.readingIds.map((id) => byId.get(id)).filter((item): item is Publication => Boolean(item));
  const completed = (signals.completedIds ?? []).map((id) => byId.get(id)).filter((item): item is Publication => Boolean(item));

  for (const publication of saved) addAffinity(affinity, publication.category, 2);
  for (const publication of read) addAffinity(affinity, publication.category, 2);
  for (const publication of completed) addAffinity(affinity, publication.category, 1);
  for (const category of signals.interests) addAffinity(affinity, category, 3);
  for (const category of signals.likedCategories ?? []) addAffinity(affinity, category, 3);
  for (const category of signals.dislikedCategories ?? []) addAffinity(affinity, category, -4);

  const excludedIds = new Set([...signals.savedIds, ...signals.readingIds]);
  const ranked = items
    .filter((item) => !excludedIds.has(item.id))
    .map((item, index) => {
      const score =
        (affinity.get(item.category) ?? 0) +
        (signals.followedAuthorIds.includes(item.authorId) ? 3 : 0) +
        ((signals.preferredLanguages ?? []).includes(item.language) ? 1 : 0);
      return { item, score, originalIndex: index };
    })
    .sort((a, b) => b.score - a.score || a.originalIndex - b.originalIndex);

  const limit = Math.max(0, signals.limit ?? ranked.length);
  const recommendations: Publication[] = [];
  const remaining = [...ranked];
  const categoryCounts = new Map<string, number>();

  while (remaining.length > 0 && recommendations.length < limit) {
    const bestIndex = remaining.findIndex(({ item }) => (categoryCounts.get(item.category) ?? 0) < 2);
    const selected = remaining.splice(bestIndex < 0 ? 0 : bestIndex, 1)[0];
    recommendations.push(selected.item);
    categoryCounts.set(selected.item.category, (categoryCounts.get(selected.item.category) ?? 0) + 1);
  }

  return recommendations;
}

function addAffinity(affinity: Map<string, number>, category: string, value: number) {
  affinity.set(category, (affinity.get(category) ?? 0) + value);
}
