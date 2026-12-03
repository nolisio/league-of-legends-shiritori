import { describe, expect, it } from 'vitest';
import { createDictionary } from '../../src/shared/dictionary';

describe('createDictionary', () => {
  it('読みから名称と分類を引ける', () => {
    const dict = createDictionary([{ reading: 'ガレン', name: 'ガレン', category: 'champion' }]);
    expect(dict.lookup('ガレン')).toEqual([{ name: 'ガレン', category: 'champion' }]);
  });

  it('登録する読みを整える (ひらがなで書いても引ける)', () => {
    const dict = createDictionary([{ reading: 'がれん', name: 'ガレン', category: 'champion' }]);
    expect(dict.lookup('ガレン')).toHaveLength(1);
  });

  it('1つの名称に複数の読みを登録できる', () => {
    const dict = createDictionary([
      { reading: 'ビーエフソード', name: 'B. F. ソード', category: 'item' },
      { reading: 'ビッグフォースソード', name: 'B. F. ソード', category: 'item' },
    ]);
    expect(dict.lookup('ビーエフソード')).toHaveLength(1);
    expect(dict.lookup('ビッグフォースソード')).toHaveLength(1);
  });

  it('同じ読みの別の名称や分類は、すべて返す', () => {
    const dict = createDictionary([
      { reading: 'ジンクス', name: 'ジンクス', category: 'champion' },
      { reading: 'ジンクス', name: 'ジンクス', category: 'skin' },
    ]);
    expect(dict.lookup('ジンクス')).toEqual([
      { name: 'ジンクス', category: 'champion' },
      { name: 'ジンクス', category: 'skin' },
    ]);
  });

  it('同じ読み・名称・分類は1件にまとめる', () => {
    const dict = createDictionary([
      { reading: 'ジンクス', name: 'ジンクス', category: 'champion' },
      { reading: 'じんくす', name: 'ジンクス', category: 'champion' },
    ]);
    expect(dict.lookup('ジンクス')).toHaveLength(1);
  });

  it('ない読みは空を返す', () => {
    const dict = createDictionary([]);
    expect(dict.lookup('ガレン')).toEqual([]);
  });

  it('読みが空の行はエラーにする', () => {
    expect(() => createDictionary([{ reading: '・', name: '不明', category: 'item' }])).toThrow(
      '読みが空です: 不明',
    );
  });
});
