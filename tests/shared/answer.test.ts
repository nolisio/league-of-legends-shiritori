import { describe, expect, it } from 'vitest';
import { judgeAnswer } from '../../src/shared/answer';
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
});
