import { describe, expect, it } from 'vitest';
import { createDictionary } from '../../src/shared/dictionary';
import { entry, row } from './fixtures';

describe('createDictionary', () => {
  it('読みから名称と分類を引ける', () => {
    const dict = createDictionary([row('ガレン', 'ガレン', 'champion')]);
    expect(dict.lookup('ガレン')).toEqual([entry('ガレン', 'champion')]);
  });

  it('ID と画像も返す', () => {
    const image = { kind: 'item', file: '3031.png', version: '16.23.1' } as const;
    const dict = createDictionary([
      {
        id: 'item:3031',
        reading: 'インフィニティエッジ',
        name: 'インフィニティ エッジ',
        category: 'item',
        image,
      },
    ]);
    expect(dict.lookup('インフィニティエッジ')).toEqual([
      { id: 'item:3031', name: 'インフィニティ エッジ', category: 'item', image },
    ]);
  });

  it('登録する読みを整える (ひらがなで書いても引ける)', () => {
    const dict = createDictionary([row('がれん', 'ガレン', 'champion')]);
    expect(dict.lookup('ガレン')).toHaveLength(1);
  });

  it('1つの名称に複数の読みを登録できる', () => {
    const dict = createDictionary([
      row('ビーエフソード', 'B. F. ソード', 'item'),
      row('ビッグフォースソード', 'B. F. ソード', 'item'),
    ]);
    expect(dict.lookup('ビーエフソード')).toHaveLength(1);
    expect(dict.lookup('ビッグフォースソード')).toHaveLength(1);
  });

  it('同じ読みの別の名称や分類は、すべて返す', () => {
    const dict = createDictionary([
      row('ジンクス', 'ジンクス', 'champion'),
      row('ジンクス', 'ジンクス', 'skin'),
    ]);
    expect(dict.lookup('ジンクス')).toEqual([
      entry('ジンクス', 'champion'),
      entry('ジンクス', 'skin'),
    ]);
  });

  it('同じ読み・名称・分類は、最初の1件にまとめる', () => {
    const dict = createDictionary([
      { ...row('ジンクス', 'ジンクス', 'skin'), id: 'skin:222001' },
      { ...row('じんくす', 'ジンクス', 'skin'), id: 'skin:222002' },
    ]);
    expect(dict.lookup('ジンクス')).toEqual([
      { id: 'skin:222001', name: 'ジンクス', category: 'skin', image: null },
    ]);
  });

  it('ない読みは空を返す', () => {
    const dict = createDictionary([]);
    expect(dict.lookup('ガレン')).toEqual([]);
  });

  it('読みが空の行はエラーにする', () => {
    expect(() => createDictionary([row('・', '不明', 'item')])).toThrow('読みが空です: 不明');
  });
});
