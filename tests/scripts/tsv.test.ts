import { describe, expect, it } from 'vitest';
import { parseTsv, serializeTsv } from '../../scripts/lib/tsv';

describe('parseTsv', () => {
  it('タブで列に分け、空行と # の行は読み飛ばす', () => {
    expect(parseTsv('# 注釈\na\tb\n\nc\td\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });
});

describe('serializeTsv', () => {
  it('行をタブと改行でつなぎ、最後に改行を付ける', () => {
    expect(
      serializeTsv([
        ['a', 'b'],
        ['c', 'd'],
      ]),
    ).toBe('a\tb\nc\td\n');
  });

  it('セルにタブや改行があるとエラーにする', () => {
    expect(() => serializeTsv([['a\tb']])).toThrow('セルにタブか改行があります');
    expect(() => serializeTsv([['a\nb']])).toThrow('セルにタブか改行があります');
  });
});
