import { normalizeReading } from './kana';

export const CATEGORIES = [
  'champion',
  'title',
  'skill',
  'passive',
  'item',
  'skin',
  'rune',
  'summoner-spell',
  'augment',
  'monster',
  'minion',
  'structure',
  'region',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** 辞書の1件。正式名称と分類。 */
export interface DictEntry {
  readonly name: string;
  readonly category: Category;
}

/** 辞書の元になる1行。1つの名称に複数の読みがあるときは、読みごとに1行ずつ書く。 */
export interface DictRow extends DictEntry {
  readonly reading: string;
}

export interface Dictionary {
  /** 整えた読み (normalizeReading の結果) に一致する名称。なければ空。 */
  lookup(normalizedReading: string): readonly DictEntry[];
}

/** 行から辞書を作る。読みは整えてから登録する。同じ読みの同じ名称と分類は1件にまとめる。 */
export function createDictionary(rows: readonly DictRow[]): Dictionary {
  const byReading = new Map<string, DictEntry[]>();

  for (const row of rows) {
    const key = normalizeReading(row.reading);
    if (key === '') {
      throw new Error(`読みが空です: ${row.name}`);
    }
    const entries = byReading.get(key) ?? [];
    const exists = entries.some((e) => e.name === row.name && e.category === row.category);
    if (!exists) {
      entries.push({ name: row.name, category: row.category });
    }
    byReading.set(key, entries);
  }

  return {
    lookup: (normalizedReading) => byReading.get(normalizedReading) ?? [],
  };
}
