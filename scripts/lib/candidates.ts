import type { DictEntry } from '../../src/shared/dictionary';

/**
 * 同じ分類で同じ名称の候補を、最初の1件にまとめる。
 * スキンの色違いを統合するときも、これを使う (括弧を外すと、基本のスキンと同じ名称になる)。
 */
export function dedupeByName(entries: readonly DictEntry[]): DictEntry[] {
  const seen = new Set<string>();
  const result: DictEntry[] = [];
  for (const entry of entries) {
    const key = `${entry.category}\u0000${entry.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result;
}

/**
 * 新しく取り込んだ候補に、前回あって今回ない候補を足す。
 * ゲームから消えた名称も、一度収録したら残すため。同じ ID は新しい方を使う。
 */
export function mergeSnapshots(
  previous: readonly DictEntry[],
  fresh: readonly DictEntry[],
): DictEntry[] {
  const freshIds = new Set(fresh.map((entry) => entry.id));
  return [...fresh, ...previous.filter((entry) => !freshIds.has(entry.id))];
}
