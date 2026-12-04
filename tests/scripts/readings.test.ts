import { describe, expect, it } from 'vitest';
import {
  draftReading,
  isKanaReading,
  needsReview,
  parseReadings,
  serializeReadings,
  updateReadings,
  type ReadingRow,
  type Tokenize,
} from '../../scripts/lib/readings';
import { entry } from '../shared/fixtures';

/** 辞書を使わない、テスト用の形態素解析。「勇士」だけ読みが分かる。 */
const tokenize: Tokenize = (text) =>
  [...text.matchAll(/勇士|[^勇士]+/gu)].map(([surface]) => ({
    surface,
    reading: surface === '勇士' ? 'ユウシ' : null,
  }));

describe('isKanaReading / needsReview', () => {
  it('かなだけなら読みにできる (「・」、空白、ひらがなも可)', () => {
    expect(isKanaReading('ミス・フォーチュン')).toBe(true);
    expect(isKanaReading('ひらがな ブラッドサースター')).toBe(true);
    expect(needsReview('ガレン')).toBe(false);
  });

  it('漢字や英数字を含むなら、確認が必要', () => {
    expect(needsReview('デマーシアの勇士')).toBe(true);
    expect(needsReview('B. F. ソード')).toBe(true);
    expect(needsReview('Q')).toBe(true);
  });

  it('空や記号だけは、かなの読みではない', () => {
    expect(isKanaReading('')).toBe(false);
    expect(isKanaReading('・')).toBe(false);
  });
});

describe('draftReading', () => {
  it('読みが分かる語は読みにし、分からない語はそのまま残す。空白は取り除く', () => {
    expect(draftReading('デマーシアの 勇士', tokenize)).toBe('デマーシアのユウシ');
  });

  it('読みが「*」のときは、そのまま残す', () => {
    expect(draftReading('B', () => [{ surface: 'B', reading: '*' }])).toBe('B');
  });
});

describe('parseReadings / serializeReadings', () => {
  const text = 'id\tname\treading\tstatus\ntitle:Garen\tデマーシアの勇士\tデマーシアノユウシ\tok\n';

  it('読み込んで、書き戻すと同じになる', () => {
    const rows = parseReadings(text);
    expect(rows).toEqual([
      { id: 'title:Garen', name: 'デマーシアの勇士', reading: 'デマーシアノユウシ', status: 'ok' },
    ]);
    expect(serializeReadings(rows)).toBe(text);
  });

  it('見出しが違えばエラー', () => {
    expect(() => parseReadings('id\tname\n')).toThrow('見出し行が違います');
  });

  it('status が draft か ok でなければエラー', () => {
    expect(() => parseReadings('id\tname\treading\tstatus\na\tb\tc\tmaybe\n')).toThrow(
      '2行目: status は draft か ok です: maybe',
    );
  });
});

describe('updateReadings', () => {
  const garenTitle = { ...entry('デマーシアの勇士', 'title'), id: 'title:Garen' };

  it('確認が必要で行がない名称は、下書きを足す。かなだけの名称は足さない', () => {
    const rows = updateReadings([], [garenTitle, entry('ガレン', 'champion')], tokenize);
    expect(rows).toEqual([
      {
        id: 'title:Garen',
        name: 'デマーシアの勇士',
        reading: 'デマーシアのユウシ',
        status: 'draft',
      },
    ]);
  });

  it('名称が同じ行は、確認済みの読みをそのまま残す', () => {
    const confirmed: ReadingRow = {
      id: 'title:Garen',
      name: 'デマーシアの勇士',
      reading: 'デマーシアノユウシ',
      status: 'ok',
    };
    expect(updateReadings([confirmed], [garenTitle], tokenize)).toEqual([confirmed]);
  });

  it('名称が変わった行は、下書きを作り直して draft に戻す', () => {
    const old: ReadingRow = { id: 'title:Garen', name: '旧称号', reading: 'キュウ', status: 'ok' };
    const rows = updateReadings([old], [garenTitle], tokenize);
    expect(rows[0]).toMatchObject({ name: 'デマーシアの勇士', status: 'draft' });
  });

  it('候補にない行 (ゲームから消えたもの) は残し、ID の順に並べる', () => {
    const removed: ReadingRow = {
      id: 'item:1',
      name: '旧アイテム',
      reading: 'キュウ',
      status: 'ok',
    };
    const rows = updateReadings([removed], [garenTitle], tokenize);
    expect(rows.map((r) => r.id)).toEqual(['item:1', 'title:Garen']);
  });
});
