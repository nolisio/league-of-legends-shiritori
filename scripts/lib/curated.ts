import type { Category, DictRow } from '../../src/shared/dictionary';
import { parseTsv } from './tsv';

/** 手作業の一覧で扱う分類。公式データにないものだけ。 */
export const CURATED_CATEGORIES = ['monster', 'minion', 'structure', 'region'] as const;

export const CURATED_HEADER = ['id', 'category', 'name', 'reading'] as const;

function isCuratedCategory(value: string): value is Category {
  return (CURATED_CATEGORIES as readonly string[]).includes(value);
}

/**
 * 手作業の一覧 (`data/curated.tsv`) を、辞書の行にする。
 * 列は id、category、name、reading。読みは人が書いたものなので、確認済みとして扱う。
 * 読みが複数あるときは「|」で区切る。画像はなし。
 */
export function parseCurated(text: string): DictRow[] {
  const [header, ...lines] = parseTsv(text);
  if (header === undefined || header.join('\t') !== CURATED_HEADER.join('\t')) {
    throw new Error(`見出し行が違います。次の列にしてください: ${CURATED_HEADER.join(', ')}`);
  }

  const seen = new Set<string>();
  const rows: DictRow[] = [];
  for (const [index, cells] of lines.entries()) {
    const label = `${index + 2}行目`;
    const [id, category, name, reading] = cells;
    if (id === undefined || category === undefined || name === undefined || reading === undefined) {
      throw new Error(`${label}: 列が足りません`);
    }
    if (!isCuratedCategory(category)) {
      throw new Error(
        `${label}: 分類は ${CURATED_CATEGORIES.join(', ')} のどれかです: ${category}`,
      );
    }
    if (!id.startsWith(`${category}:`)) {
      throw new Error(`${label}: id は「${category}:」で始めてください: ${id}`);
    }
    if (seen.has(id)) throw new Error(`${label}: id が重複しています: ${id}`);
    seen.add(id);

    const readings = reading
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part !== '');
    if (name.trim() === '' || readings.length === 0) {
      throw new Error(`${label}: name と reading は必須です`);
    }
    for (const r of readings) {
      rows.push({ id, name: name.trim(), category, image: null, reading: r });
    }
  }
  return rows;
}
