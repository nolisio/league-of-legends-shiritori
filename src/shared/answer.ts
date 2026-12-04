import type { DictEntry, Dictionary } from './dictionary';
import { endsWithN, headChar, normalizeReading, tailChar } from './kana';

export type InvalidReason =
  'too_long' | 'empty' | 'wrong_head' | 'not_in_dictionary' | 'already_used';

export type Verdict =
  | { readonly kind: 'invalid'; readonly reason: InvalidReason }
  | {
      readonly kind: 'valid';
      /** 整えた読み。使用済みの記録に使う。 */
      readonly reading: string;
      /** 該当する名称と分類 (複数ありうる)。 */
      readonly entries: readonly DictEntry[];
      /** 次の人が使う頭文字。 */
      readonly nextHead: string;
      /** 「ン」で終わるか。true なら、回答した人の負け。 */
      readonly endsWithN: boolean;
    };

/** 整える前の入力の長さ (UTF-16) の上限。長い入力による負荷を防ぐ。 */
export const MAX_ANSWER_LENGTH = 100;

function invalid(reason: InvalidReason): Verdict {
  return { kind: 'invalid', reason };
}

/**
 * 回答を判定する。無効な回答は、次の順で最初に当たる理由を返す。
 * 長すぎる → 空 → 頭文字が違う → 辞書にない → 使用済み。
 * 「ン」で終わる回答は有効で、負けにするかどうかは呼び出し側が endsWithN で決める。
 *
 * @param input 入力された文字列 (整えていないもの)
 * @param requiredHead 求められる頭文字。tailChar の結果か、最初に出した文字 (整え済み)
 * @param usedReadings 使用済みの読み (整え済み)
 */
export function judgeAnswer(
  input: string,
  requiredHead: string,
  usedReadings: ReadonlySet<string>,
  dictionary: Dictionary,
): Verdict {
  if (input.length > MAX_ANSWER_LENGTH) return invalid('too_long');

  const reading = normalizeReading(input);
  const head = headChar(reading);
  const nextHead = tailChar(reading);
  if (head === null || nextHead === null) return invalid('empty');
  if (head !== requiredHead) return invalid('wrong_head');

  const entries = dictionary.lookup(reading);
  if (entries.length === 0) return invalid('not_in_dictionary');
  if (usedReadings.has(reading)) return invalid('already_used');

  return { kind: 'valid', reading, entries, nextHead, endsWithN: endsWithN(reading) };
}
