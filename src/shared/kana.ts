/** 小文字のかなを、しりとりで使う大文字に直す表 (カタカナ)。 */
const SMALL_TO_LARGE: Readonly<Record<string, string>> = {
  ァ: 'ア',
  ィ: 'イ',
  ゥ: 'ウ',
  ェ: 'エ',
  ォ: 'オ',
  ッ: 'ツ',
  ャ: 'ヤ',
  ュ: 'ユ',
  ョ: 'ヨ',
  ヮ: 'ワ',
  ヵ: 'カ',
  ヶ: 'ケ',
};

const LONG_MARK = 'ー';

function hiraganaToKatakana(text: string): string {
  return text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
}

/**
 * 回答や辞書の読みを、比較できる形に整える。
 * 全角・半角をそろえ、空白と記号を取り除き、ひらがなをカタカナにする。
 * 見えない文字 (幅ゼロ、制御文字、結合記号) も取り除く。
 * かな以外の文字 (漢字、英字) はそのまま残る。辞書の読みはかなだけなので、一致しない。
 */
export function normalizeReading(input: string): string {
  const unified = input.normalize('NFKC').replace(/[\s\p{P}\p{S}\p{Cc}\p{Cf}\p{Mn}]/gu, '');
  return hiraganaToKatakana(unified);
}

/** 読みの先頭の文字。先頭が長音のときと、空のときは null。 */
export function headChar(reading: string): string | null {
  const first = [...reading][0];
  if (first === undefined || first === LONG_MARK) return null;
  return first;
}

/**
 * 次の人が使う頭文字。
 * 語尾の長音はすべて取り除いて直前の文字を使い、小文字は大文字に直す。
 * 濁点と半濁点はそのまま。空のときと、長音だけのときは null。
 */
export function tailChar(reading: string): string | null {
  const chars = [...reading];
  while (chars.at(-1) === LONG_MARK) chars.pop();
  const last = chars.at(-1);
  if (last === undefined) return null;
  return SMALL_TO_LARGE[last] ?? last;
}

/** 「ン」で終わる読みか。長音と小文字の規則を適用したあとの文字で判定する。 */
export function endsWithN(reading: string): boolean {
  return tailChar(reading) === 'ン';
}
