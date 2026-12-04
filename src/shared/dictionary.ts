import type { ImageRef } from './image';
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

/** 辞書の1件。ID、正式名称、分類、画像。 */
export interface DictEntry {
  /** 分類と元データの番号を合わせた、変わらない ID (例: `item:3031`)。読みの確認ファイルが、これで行を引く。 */
  readonly id: string;
  readonly name: string;
  readonly category: Category;
  /** 表示する画像。ないときは null。 */
  readonly image: ImageRef | null;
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
      entries.push({ id: row.id, name: row.name, category: row.category, image: row.image });
    }
    byReading.set(key, entries);
  }

  return {
    lookup: (normalizedReading) => byReading.get(normalizedReading) ?? [],
  };
}
