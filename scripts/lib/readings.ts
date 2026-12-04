import type { DictEntry } from '../../src/shared/dictionary';
import { normalizeReading } from '../../src/shared/kana';
import { parseTsv, serializeTsv } from './tsv';

/** 読みの確認ファイル (`data/readings.tsv`) の1行。 */
export interface ReadingRow {
  readonly id: string;
  /** 下書きを作ったときの名称。名称が変わったら、読みを確認し直すために使う。 */
  readonly name: string;
  /** 読み。複数あるときは「|」で区切る。 */
  readonly reading: string;
  /** `draft` は未確認、`ok` は人が確認した。 */
  readonly status: 'draft' | 'ok';
}

export const READINGS_HEADER = ['id', 'name', 'reading', 'status'] as const;

const KANA_ONLY = /^[ァ-ヺー]+$/u;

/** かな (ひらがな、カタカナ、長音) だけの読みか。「・」、空白、記号は無視する。 */
export function isKanaReading(reading: string): boolean {
  return KANA_ONLY.test(normalizeReading(reading));
}

/** 名称がかなだけなら、そのまま読みにできる。そうでなければ、人が読みを確認する。 */
export function needsReview(name: string): boolean {
  return !isKanaReading(name);
}

/** 形態素解析の結果のうち、使う部分。`reading` は、読みが分からないとき null。 */
export type Tokenize = (
  text: string,
) => readonly { readonly surface: string; readonly reading: string | null }[];

/** 読みの下書き。読みが分からない語 (英字など) は、そのまま残す。人が直す。 */
export function draftReading(name: string, tokenize: Tokenize): string {
  return tokenize(name)
    .map((token) =>
      token.reading === null || token.reading === '*' ? token.surface : token.reading,
    )
    .join('')
    .replace(/\s+/g, '');
}

export function parseReadings(text: string): ReadingRow[] {
  const [header, ...lines] = parseTsv(text);
  if (header === undefined || header.join('\t') !== READINGS_HEADER.join('\t')) {
    throw new Error(`見出し行が違います。次の列にしてください: ${READINGS_HEADER.join(', ')}`);
  }
  return lines.map((cells, index) => {
    const [id, name, reading, status] = cells;
    if (id === undefined || name === undefined || reading === undefined) {
      throw new Error(`${index + 2}行目: 列が足りません`);
    }
    if (status !== 'draft' && status !== 'ok') {
      throw new Error(`${index + 2}行目: status は draft か ok です: ${status ?? ''}`);
    }
    return { id, name, reading, status };
  });
}

export function serializeReadings(rows: readonly ReadingRow[]): string {
  return serializeTsv([
    [...READINGS_HEADER],
    ...rows.map((row) => [row.id, row.name, row.reading, row.status]),
  ]);
}

/**
 * 候補に合わせて、読みの確認ファイルを更新する。
 * - 確認が必要な名称で、まだ行がないものは、下書きを足す (draft)。
 * - 行があって名称が同じなら、そのまま残す (確認済みの読みを消さない)。
 * - 行があって名称が変わったなら、下書きを作り直して draft に戻す。
 * - 候補にない ID の行 (ゲームから消えたもの) は、そのまま残す。
 * 結果は ID の順に並べる。
 */
export function updateReadings(
  existing: readonly ReadingRow[],
  candidates: readonly DictEntry[],
  tokenize: Tokenize,
): ReadingRow[] {
  const byId = new Map(existing.map((row) => [row.id, row]));
  for (const candidate of candidates) {
    if (!needsReview(candidate.name)) continue;
    const current = byId.get(candidate.id);
    if (current?.name === candidate.name) continue;
    byId.set(candidate.id, {
      id: candidate.id,
      name: candidate.name,
      reading: draftReading(candidate.name, tokenize),
      status: 'draft',
    });
  }
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
