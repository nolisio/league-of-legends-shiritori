import type { Category, DictEntry, DictRow } from '../../src/shared/dictionary';

/** テスト用の辞書の行。ID は「分類:名称」、画像はなし。 */
export function row(reading: string, name: string, category: Category): DictRow {
  return { id: `${category}:${name}`, reading, name, category, image: null };
}

/** `row` で作った行が、辞書から返されるときの形。 */
export function entry(name: string, category: Category): DictEntry {
  return { id: `${category}:${name}`, name, category, image: null };
}
