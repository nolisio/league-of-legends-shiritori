import { describe, expect, it } from 'vitest';
import { parseCurated } from '../../scripts/lib/curated';

const header = 'id\tcategory\tname\treading';

describe('parseCurated', () => {
  it('行を辞書の行にする。読みが複数なら、読みごとに1行', () => {
    const rows = parseCurated(
      `${header}\nmonster:baron\tmonster\tバロン・ナシャー\tバロンナシャー|バロン\n`,
    );
    expect(rows).toEqual([
      {
        id: 'monster:baron',
        name: 'バロン・ナシャー',
        category: 'monster',
        image: null,
        reading: 'バロンナシャー',
      },
      {
        id: 'monster:baron',
        name: 'バロン・ナシャー',
        category: 'monster',
        image: null,
        reading: 'バロン',
      },
    ]);
  });

  it('見出しだけなら、空にする。# の行と空行は無視する', () => {
    expect(parseCurated(`# 手作業の一覧\n\n${header}\n`)).toEqual([]);
  });

  it('見出しが違えばエラー', () => {
    expect(() => parseCurated('id\tname\n')).toThrow('見出し行が違います');
  });

  it('分類が手作業のものでなければエラー', () => {
    expect(() => parseCurated(`${header}\nitem:1\titem\tX\tエックス\n`)).toThrow(
      '2行目: 分類は monster, minion, structure, region のどれかです: item',
    );
  });

  it('id が分類で始まらなければエラー', () => {
    expect(() => parseCurated(`${header}\nbaron\tmonster\tバロン\tバロン\n`)).toThrow(
      '2行目: id は「monster:」で始めてください: baron',
    );
  });

  it('id の重複はエラー', () => {
    const line = 'monster:baron\tmonster\tバロン\tバロン';
    expect(() => parseCurated(`${header}\n${line}\n${line}\n`)).toThrow(
      '3行目: id が重複しています: monster:baron',
    );
  });

  it('読みが空ならエラー', () => {
    expect(() => parseCurated(`${header}\nmonster:baron\tmonster\tバロン\t \n`)).toThrow(
      '2行目: name と reading は必須です',
    );
  });

  it('列が足りなければエラー', () => {
    expect(() => parseCurated(`${header}\nmonster:baron\tmonster\n`)).toThrow(
      '2行目: 列が足りません',
    );
  });
});
