import type { Category, DictEntry, DictRow } from '../../src/shared/dictionary';
import { dedupeByName } from './candidates';
import { isKanaReading, needsReview, type ReadingRow } from './readings';

export interface BuildInput {
  readonly candidates: readonly DictEntry[];
  readonly readings: readonly ReadingRow[];
  /** 手作業の一覧の行 (読みは確認済み)。 */
  readonly curated: readonly DictRow[];
}

export interface CategoryReport {
  readonly category: Category;
  readonly total: number;
  /** かなだけの名称で、名称をそのまま読みにしたもの。 */
  readonly auto: number;
  /** 人が読みを確認したもの (手作業の一覧を含む)。 */
  readonly verified: number;
  /** 読みが未確認で、辞書に入らないもの。 */
  readonly unverified: number;
}

export interface BuildResult {
  readonly rows: DictRow[];
  readonly report: CategoryReport[];
  /** 未確認の名称。公開前に、これをゼロにする。 */
  readonly unverified: DictEntry[];
  /** 確認済みなのに読みがおかしい行。 */
  readonly errors: string[];
}

/**
 * 候補、読みの確認ファイル、手作業の一覧から、辞書の行を作る。
 * 辞書に入るのは、かなだけの名称と、人が確認した読み (status が ok) だけ。
 */
export function buildRows(input: BuildInput): BuildResult {
  const readingsById = new Map(input.readings.map((row) => [row.id, row]));
  const rows: DictRow[] = [];
  const unverified: DictEntry[] = [];
  const errors: string[] = [];
  const counts = new Map<
    Category,
    { total: number; auto: number; verified: number; unverified: number }
  >();
  const countsOf = (category: Category) => {
    const found = counts.get(category) ?? { total: 0, auto: 0, verified: 0, unverified: 0 };
    counts.set(category, found);
    return found;
  };

  for (const entry of dedupeByName(input.candidates)) {
    const count = countsOf(entry.category);
    count.total += 1;

    if (!needsReview(entry.name)) {
      rows.push({ ...entry, reading: entry.name });
      count.auto += 1;
      continue;
    }

    const row = readingsById.get(entry.id);
    if (row?.status !== 'ok' || row.name !== entry.name) {
      unverified.push(entry);
      count.unverified += 1;
      continue;
    }

    const readings = row.reading
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part !== '');
    const bad = readings.find((reading) => !isKanaReading(reading));
    if (readings.length === 0 || bad !== undefined) {
      errors.push(`${entry.id} ${entry.name}: 読みにかな以外が含まれるか、空です (${row.reading})`);
      unverified.push(entry);
      count.unverified += 1;
      continue;
    }
    for (const reading of readings) rows.push({ ...entry, reading });
    count.verified += 1;
  }

  for (const row of input.curated) {
    rows.push(row);
  }
  const curatedIds = new Set<string>();
  for (const row of input.curated) {
    if (curatedIds.has(row.id)) continue;
    curatedIds.add(row.id);
    const count = countsOf(row.category);
    count.total += 1;
    count.verified += 1;
  }

  const report = [...counts.entries()].map(([category, count]) => ({ category, ...count }));
  return { rows, report, unverified, errors };
}

/** 集計を、表にして文字列にする。 */
export function formatReport(report: readonly CategoryReport[]): string {
  const lines = report.map(
    (r) =>
      `${r.category.padEnd(16)} 全体 ${String(r.total).padStart(5)}  自動 ${String(r.auto).padStart(5)}  確認済み ${String(r.verified).padStart(5)}  未確認 ${String(r.unverified).padStart(5)}`,
  );
  const unverified = report.reduce((sum, r) => sum + r.unverified, 0);
  return `${lines.join('\n')}\n未確認の合計: ${unverified}\n`;
}

/** `{"ddragonVersion": ..., "<key>": [...]}` を、1件1行で書く (差分を見やすくする)。 */
export function formatListFile(
  key: 'entries' | 'rows',
  ddragonVersion: string,
  items: readonly object[],
): string {
  const lines = items.map((item) => JSON.stringify(item)).join(',\n');
  return `{"ddragonVersion":${JSON.stringify(ddragonVersion)},"${key}":[\n${lines}\n]}\n`;
}
