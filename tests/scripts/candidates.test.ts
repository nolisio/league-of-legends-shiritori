import { describe, expect, it } from 'vitest';
import { dedupeByName, mergeSnapshots } from '../../scripts/lib/candidates';
import { entry } from '../shared/fixtures';

describe('dedupeByName', () => {
  it('同じ分類で同じ名称は、最初の1件にする', () => {
    const first = { ...entry('メカトロックス', 'skin'), id: 'skin:1' };
    const second = { ...entry('メカトロックス', 'skin'), id: 'skin:2' };
    expect(dedupeByName([first, second])).toEqual([first]);
  });

  it('分類が違えば、同じ名称でも別にする', () => {
    const list = [entry('ジンクス', 'champion'), entry('ジンクス', 'skin')];
    expect(dedupeByName(list)).toEqual(list);
  });
});

describe('mergeSnapshots', () => {
  it('今回ない前回の候補を、後ろに残す', () => {
    const removed = entry('消えた名称', 'item');
    const kept = entry('残る名称', 'item');
    expect(mergeSnapshots([removed, kept], [kept])).toEqual([kept, removed]);
  });

  it('同じ ID は、新しい方を使う', () => {
    const old = { ...entry('旧名称', 'item'), id: 'item:1' };
    const renamed = { ...entry('新名称', 'item'), id: 'item:1' };
    expect(mergeSnapshots([old], [renamed])).toEqual([renamed]);
  });
});
