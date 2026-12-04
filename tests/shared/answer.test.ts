import { describe, expect, it } from 'vitest';
import { MAX_ANSWER_LENGTH, judgeAnswer } from '../../src/shared/answer';
import { createDictionary } from '../../src/shared/dictionary';

const dictionary = createDictionary([
  { reading: 'ガレン', name: 'ガレン', category: 'champion' },
  { reading: 'ジンクス', name: 'ジンクス', category: 'champion' },
  { reading: 'ジンクス', name: 'ジンクス', category: 'skin' },
  { reading: 'ブラッドサースター', name: 'ブラッドサースター', category: 'item' },
  { reading: 'ジャー', name: 'ジャー', category: 'item' },
]);

const none: ReadonlySet<string> = new Set();

describe('judgeAnswer', () => {
  it('有効な回答は、読みと該当する名称と次の頭文字を返す', () => {
    expect(judgeAnswer('ジンクス', 'ジ', none, dictionary)).toEqual({
      kind: 'valid',
      reading: 'ジンクス',
      entries: [
        { name: 'ジンクス', category: 'champion' },
        { name: 'ジンクス', category: 'skin' },
      ],
      nextHead: 'ス',
      endsWithN: false,
    });
  });

  it('ひらがなで入力しても有効', () => {
    const verdict = judgeAnswer('じんくす', 'ジ', none, dictionary);
    expect(verdict.kind).toBe('valid');
  });

  it('語尾の長音は直前の文字を次の頭文字にする', () => {
    const verdict = judgeAnswer('ブラッドサースター', 'ブ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', nextHead: 'タ', endsWithN: false });
  });

  it('語尾の長音のあとの小文字は大文字に直す', () => {
    const verdict = judgeAnswer('ジャー', 'ジ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', nextHead: 'ヤ' });
  });

  it('「ン」で終わる回答は有効で、endsWithN が true', () => {
    const verdict = judgeAnswer('ガレン', 'ガ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', nextHead: 'ン', endsWithN: true });
  });

  it('記号だけの入力は empty', () => {
    expect(judgeAnswer('！！！', 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'empty',
    });
    expect(judgeAnswer('', 'ガ', none, dictionary)).toEqual({ kind: 'invalid', reason: 'empty' });
  });

  it('頭文字が違うときは wrong_head', () => {
    expect(judgeAnswer('ジンクス', 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'wrong_head',
    });
  });

  it('辞書にないときは not_in_dictionary', () => {
    expect(judgeAnswer('ガリオ', 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'not_in_dictionary',
    });
  });

  it('使用済みのときは already_used', () => {
    const used = new Set(['ジンクス']);
    expect(judgeAnswer('ジンクス', 'ジ', used, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'already_used',
    });
  });

  it('頭文字が違うことを、辞書にないことより先に伝える', () => {
    expect(judgeAnswer('ガリオ', 'ジ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'wrong_head',
    });
  });

  it('辞書にないことを、使用済みより先に伝える', () => {
    const used = new Set(['ガリオ']);
    expect(judgeAnswer('ガリオ', 'ガ', used, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'not_in_dictionary',
    });
  });

  it('見えない文字が混じっていても、同じ回答として扱う', () => {
    const verdict = judgeAnswer('\u200Bガ\u200Bレン', 'ガ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', reading: 'ガレン' });
  });

  it('長すぎる入力は、整える前に too_long にする', () => {
    const long = 'ガ'.repeat(MAX_ANSWER_LENGTH + 1);
    expect(judgeAnswer(long, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'too_long',
    });
  });

  it('上限ちょうどの長さは、長さの理由では無効にしない', () => {
    const atLimit = 'ガ'.repeat(MAX_ANSWER_LENGTH);
    expect(judgeAnswer(atLimit, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'not_in_dictionary',
    });
  });

  it('展開されて長くなる文字も、整える前の長さで止める', () => {
    const expanding = '\uFDFA'.repeat(MAX_ANSWER_LENGTH + 1);
    expect(judgeAnswer(expanding, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'too_long',
    });
  });

  it('too_long を、empty より先に伝える', () => {
    const longSpaces = ' '.repeat(MAX_ANSWER_LENGTH + 1);
    expect(judgeAnswer(longSpaces, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'too_long',
    });
  });
});
