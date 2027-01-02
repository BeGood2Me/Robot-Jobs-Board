/** Bigram Dice coefficient, 0–100 scale for review thresholds. */
export function diceSimilarityPercent(a: string, b: string): number {
  const x = a.trim();
  const y = b.trim();
  if (!x || !y) return 0;
  if (x === y) return 100;
  if (x.length < 2 || y.length < 2) {
    return x === y ? 100 : 0;
  }
  const bigrams = (s: string): Map<string, number> => {
    const m = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) {
      const bg = s.slice(i, i + 2);
      m.set(bg, (m.get(bg) ?? 0) + 1);
    }
    return m;
  };
  const bx = bigrams(x);
  const by = bigrams(y);
  let inter = 0;
  for (const [bg, n] of bx) {
    inter += Math.min(n, by.get(bg) ?? 0);
  }
  const total = [...bx.values()].reduce((s, n) => s + n, 0) + [...by.values()].reduce((s, n) => s + n, 0);
  if (!total) return 0;
  return Math.round((200 * inter) / total);
}