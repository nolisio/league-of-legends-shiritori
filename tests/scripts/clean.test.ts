import { describe, expect, it } from 'vitest';
import {
  cleanItemName,
  cleanName,
  splitSkillName,
  stripTrailingParens,
} from '../../scripts/lib/clean';

describe('cleanName', () => {
  it('装飾タグを取り除く', () => {
    expect(cleanName('<rarityLegendary>乱れ撃ち</rarityLegendary>')).toBe('乱れ撃ち');
  });

  it('空白を1つにまとめ、前後を取る', () => {
    expect(cleanName('  インフィニティ   エッジ ')).toBe('インフィニティ エッジ');
  });
});

describe('cleanItemName', () => {
  it('<br> より前を名称にする', () => {
    const raw =
      '<rarityLegendary>乱れ撃ち</rarityLegendary><br><subtitleLeft><silver>500シルバーサーペント</silver></subtitleLeft>';
    expect(cleanItemName(raw)).toBe('乱れ撃ち');
  });

  it('<br> がなければ、そのまま整える', () => {
    expect(cleanItemName('インフィニティ エッジ')).toBe('インフィニティ エッジ');
  });

  it('<br /> の書き方でも切る', () => {
    expect(cleanItemName('名称<br />注記')).toBe('名称');
  });
});

describe('splitSkillName', () => {
  it('「/」で並ぶ名称を分ける', () => {
    expect(splitSkillName('カニングスイープ/サンダリングスラム')).toEqual([
      'カニングスイープ',
      'サンダリングスラム',
    ]);
  });

  it('前後の空白と空の要素を取り除く', () => {
    expect(splitSkillName('A / B /')).toEqual(['A', 'B']);
  });

  it('「/」がなければ1つ', () => {
    expect(splitSkillName('断固たる一撃')).toEqual(['断固たる一撃']);
  });
});

describe('stripTrailingParens', () => {
  it('末尾の括弧を外す', () => {
    expect(stripTrailingParens('メカトロックス (オブシディアン)')).toBe('メカトロックス');
  });

  it('全角の括弧も外す', () => {
    expect(stripTrailingParens('メカトロックス（パール）')).toBe('メカトロックス');
  });

  it('括弧がなければそのまま', () => {
    expect(stripTrailingParens('K/DA アーリ')).toBe('K/DA アーリ');
  });

  it('途中の括弧は外さない', () => {
    expect(stripTrailingParens('A (B) C')).toBe('A (B) C');
  });

  it('括弧しかないときは元の名称を返す', () => {
    expect(stripTrailingParens('(色違い)')).toBe('(色違い)');
  });
});
