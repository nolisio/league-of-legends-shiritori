import { describe, expect, it } from 'vitest';
import { buildRows, formatListFile, formatReport } from '../../scripts/lib/build';
import type { ReadingRow } from '../../scripts/lib/readings';
import { createDictionary, type DictRow } from '../../src/shared/dictionary';
import { entry } from '../shared/fixtures';

const garen = entry('ガレン', 'champion');
const title = { ...entry('デマーシアの勇士', 'title'), id: 'title:Garen' };
const confirmed: ReadingRow = {
  id: 'title:Garen',
  name: 'デマーシアの勇士',
  reading: 'デマーシアノユウシ|デマーシアのゆうし',
  status: 'ok',
};

describe('buildRows', () => {
  it('かなだけの名称は、名称をそのまま読みにする', () => {
    const { rows, report } = buildRows({ candidates: [garen], readings: [], curated: [] });
    expect(rows).toEqual([{ ...garen, reading: 'ガレン' }]);
    expect(report).toEqual([
      { category: 'champion', total: 1, auto: 1, verified: 0, unverified: 0 },
    ]);
  });

  it('確認済みの読みは、読みごとに1行にする', () => {
    const { rows, unverified } = buildRows({
      candidates: [title],
      readings: [confirmed],
      curated: [],
    });
    expect(rows.map((r) => r.reading)).toEqual(['デマーシアノユウシ', 'デマーシアのゆうし']);
    expect(unverified).toEqual([]);
  });

  it('下書きのままの名称は、辞書に入れず、未確認に数える', () => {
    const draft: ReadingRow = { ...confirmed, status: 'draft' };
    const { rows, unverified, report } = buildRows({
      candidates: [title],
      readings: [draft],
      curated: [],
    });
    expect(rows).toEqual([]);
    expect(unverified).toEqual([title]);
    expect(report[0]).toMatchObject({ category: 'title', unverified: 1 });
  });

  it('読みの行がない名称も、未確認に数える', () => {
    const { unverified } = buildRows({ candidates: [title], readings: [], curated: [] });
    expect(unverified).toEqual([title]);
  });

  it('確認したあとに名称が変わった行は、未確認に戻す', () => {
    const renamed = { ...title, name: '新しい称号' };
    const { unverified } = buildRows({ candidates: [renamed], readings: [confirmed], curated: [] });
    expect(unverified).toEqual([renamed]);
  });

  it('確認済みなのに、読みにかな以外があれば、エラーにして未確認に数える', () => {
    const bad: ReadingRow = { ...confirmed, reading: 'デマーシアのYUUSHI' };
    const { rows, errors, unverified } = buildRows({
      candidates: [title],
      readings: [bad],
      curated: [],
    });
    expect(rows).toEqual([]);
    expect(errors).toEqual([
      'title:Garen デマーシアの勇士: 読みにかな以外が含まれるか、空です (デマーシアのYUUSHI)',
    ]);
    expect(unverified).toEqual([title]);
  });

  it('同じ分類で同じ名称は、最初の1件にまとめる', () => {
    const first = { ...entry('ブラッドムーン', 'skin'), id: 'skin:1' };
    const second = { ...entry('ブラッドムーン', 'skin'), id: 'skin:2' };
    const { rows } = buildRows({ candidates: [first, second], readings: [], curated: [] });
    expect(rows.map((r) => r.id)).toEqual(['skin:1']);
  });

  it('手作業の一覧は、確認済みとして加える', () => {
    const curatedRow: DictRow = {
      id: 'monster:baron',
      name: 'バロン・ナシャー',
      category: 'monster',
      image: null,
      reading: 'バロンナシャー',
    };
    const { rows, report } = buildRows({ candidates: [], readings: [], curated: [curatedRow] });
    expect(rows).toEqual([curatedRow]);
    expect(report).toEqual([
      { category: 'monster', total: 1, auto: 0, verified: 1, unverified: 0 },
    ]);
  });

  it('作った行から、辞書を作れる', () => {
    const { rows } = buildRows({ candidates: [garen, title], readings: [confirmed], curated: [] });
    const dictionary = createDictionary(rows);
    expect(dictionary.lookup('ガレン')).toEqual([garen]);
    expect(dictionary.lookup('デマーシアノユウシ')).toEqual([title]);
  });
});

describe('formatReport', () => {
  it('分類ごとの行と、未確認の合計を出す', () => {
    const text = formatReport([
      { category: 'champion', total: 3, auto: 3, verified: 0, unverified: 0 },
      { category: 'title', total: 2, auto: 0, verified: 1, unverified: 1 },
    ]);
    expect(text).toContain('champion');
    expect(text).toContain('未確認の合計: 1');
  });
});

describe('formatListFile', () => {
  it('1件1行で書き、JSON として読める', () => {
    const text = formatListFile('rows', '16.23.1', [{ a: 1 }, { a: 2 }]);
    expect(text).toBe('{"ddragonVersion":"16.23.1","rows":[\n{"a":1},\n{"a":2}\n]}\n');
    expect(JSON.parse(text)).toEqual({ ddragonVersion: '16.23.1', rows: [{ a: 1 }, { a: 2 }] });
  });
});
