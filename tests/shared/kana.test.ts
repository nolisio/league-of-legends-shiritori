import { describe, expect, it } from 'vitest';
import { endsWithN, headChar, normalizeReading, tailChar } from '../../src/shared/kana';

describe('normalizeReading', () => {
  it('ひらがなをカタカナにする', () => {
    expect(normalizeReading('ひらがな')).toBe('ヒラガナ');
  });

  it('半角カナを全角にそろえ、濁点を合成する', () => {
    expect(normalizeReading('ｶﾞﾚﾝ')).toBe('ガレン');
  });

  it('「・」、空白、記号を取り除く', () => {
    expect(normalizeReading('ミス・フォーチュン')).toBe('ミスフォーチュン');
    expect(normalizeReading(' ガ レ ン！ ')).toBe('ガレン');
    expect(normalizeReading('「ジンクス」')).toBe('ジンクス');
  });

  it('長音は取り除かない', () => {
    expect(normalizeReading('サーペント')).toBe('サーペント');
  });

  it('ヴを保つ (ひらがなの「ゔ」もヴにする)', () => {
    expect(normalizeReading('ヴェイン')).toBe('ヴェイン');
    expect(normalizeReading('ゔぇいん')).toBe('ヴェイン');
  });

  it('かな以外の文字はそのまま残す (全角英字は半角にそろう)', () => {
    expect(normalizeReading('漢字Ａ')).toBe('漢字A');
  });

  it('空の入力は空にする', () => {
    expect(normalizeReading('')).toBe('');
    expect(normalizeReading('！？')).toBe('');
  });

  it('幅ゼロの文字、BOM、制御文字を取り除く', () => {
    expect(normalizeReading('\u200Bガレン')).toBe('ガレン');
    expect(normalizeReading('ガ\u200Bレン')).toBe('ガレン');
    expect(normalizeReading('\uFEFFガレン')).toBe('ガレン');
    expect(normalizeReading('ガ\u0000レン')).toBe('ガレン');
    expect(normalizeReading('\u202Eガレン')).toBe('ガレン');
  });

  it('絵文字の異体字選択子を取り除く', () => {
    expect(normalizeReading('\u2764\uFE0Fガレン')).toBe('ガレン');
  });

  it('濁点を、合成した文字として保つ', () => {
    expect(normalizeReading('カ\u3099レン')).toBe('ガレン');
    expect(normalizeReading('ガレン')).toBe('ガレン');
  });
});

describe('headChar', () => {
  it('先頭の文字を返す', () => {
    expect(headChar('ガレン')).toBe('ガ');
    expect(headChar('ヴェイン')).toBe('ヴ');
  });

  it('空のとき、先頭が長音のときは null', () => {
    expect(headChar('')).toBeNull();
    expect(headChar('ーア')).toBeNull();
  });
});

describe('tailChar', () => {
  it('最後の文字を返す', () => {
    expect(tailChar('ガレン')).toBe('ン');
    expect(tailChar('ダリウス')).toBe('ス');
  });

  it('語尾の長音は直前の文字を使う', () => {
    expect(tailChar('ブラッドサースター')).toBe('タ');
    expect(tailChar('ティーモ')).toBe('モ');
  });

  it('長音が続くときは、すべて取り除く', () => {
    expect(tailChar('ラーー')).toBe('ラ');
  });

  it('小文字は大文字に直す', () => {
    expect(tailChar('ガッ')).toBe('ツ');
    expect(tailChar('ヴァ')).toBe('ア');
    expect(tailChar('ジョ')).toBe('ヨ');
  });

  it('長音を取り除いたあとの小文字も大文字に直す', () => {
    expect(tailChar('ジャー')).toBe('ヤ');
  });

  it('濁点と半濁点はそのまま', () => {
    expect(tailChar('ガレギ')).toBe('ギ');
    expect(tailChar('ロッポ')).toBe('ポ');
    expect(tailChar('ヴ')).toBe('ヴ');
  });

  it('空のとき、長音だけのときは null', () => {
    expect(tailChar('')).toBeNull();
    expect(tailChar('ー')).toBeNull();
  });
});

describe('endsWithN', () => {
  it('「ン」で終わるとき true', () => {
    expect(endsWithN('ガレン')).toBe(true);
  });

  it('語尾の長音を取り除いたあとが「ン」でも true', () => {
    expect(endsWithN('ガレンー')).toBe(true);
  });

  it('「ン」で終わらないとき false', () => {
    expect(endsWithN('ガレ')).toBe(false);
    expect(endsWithN('ジャー')).toBe(false);
    expect(endsWithN('')).toBe(false);
  });
});
