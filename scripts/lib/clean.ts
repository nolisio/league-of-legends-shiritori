const TAG = /<[^>]*>/g;
const LINE_BREAK = /<br\s*\/?>/i;

/** 名称を整える。装飾タグを取り除き、空白を1つにまとめ、前後の空白を取る。 */
export function cleanName(raw: string): string {
  return raw.replace(TAG, '').replace(/\s+/g, ' ').trim();
}

/** アイテム名。`<br>` より前だけを名称とする (後ろは価格などの注記)。 */
export function cleanItemName(raw: string): string {
  const head = raw.split(LINE_BREAK)[0] ?? '';
  return cleanName(head);
}

/** スキルの名称。「/」で2つの名称が並ぶものは分ける (例: 変形するスキル)。 */
export function splitSkillName(raw: string): string[] {
  return cleanName(raw)
    .split('/')
    .map((part) => part.trim())
    .filter((part) => part !== '');
}

/**
 * スキン名の末尾の括弧 (色違いなど) を外す。
 * 括弧のほかに何も残らないときは、元の名称を返す。
 */
export function stripTrailingParens(name: string): string {
  const stripped = name.replace(/\s*[(（][^()（）]*[)）]\s*$/u, '').trim();
  return stripped === '' ? name : stripped;
}
