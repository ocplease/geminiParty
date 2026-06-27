export function createSessionPlaylist(questionIds: string[], playerCount: number): string[] {
  const requestedCount = Math.max(1, Math.min(questionIds.length, playerCount + 2));
  return questionIds.slice(0, requestedCount);
}
