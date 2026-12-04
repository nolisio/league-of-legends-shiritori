import { describe, expect, it } from 'vitest';
import {
  extractAugments,
  extractChampionData,
  extractItems,
  extractRunes,
  extractSummonerSpells,
  type ChampionFullSource,
} from '../../scripts/lib/extract';

const V = '16.23.1';

const championSource: ChampionFullSource = {
  data: {
    Garen: {
      id: 'Garen',
      name: 'ガレン',
      title: 'デマーシアの勇士',
      image: { full: 'Garen.png' },
      passive: { name: 'タフガイ', image: { full: 'Garen_Passive.png' } },
      spells: [
        { id: 'GarenQ', name: '断固たる一撃', image: { full: 'GarenQ.png' } },
        { id: 'GarenW2', name: 'カニング/サンダリング', image: { full: 'GarenW2.png' } },
      ],
      skins: [
        { id: '86000', num: 0, name: 'default' },
        { id: '86001', num: 1, name: '紅のガレン' },
        { id: '86002', num: 2, name: '紅のガレン (パール)' },
      ],
    },
  },
};

describe('extractChampionData', () => {
  const entries = extractChampionData(championSource, V);
  const byId = (id: string) => entries.find((e) => e.id === id);

  it('チャンピオンと称号は、チャンピオンの画像を使う', () => {
    const portrait = { kind: 'champion', file: 'Garen.png', version: V };
    expect(byId('champion:Garen')).toEqual({
      id: 'champion:Garen',
      name: 'ガレン',
      category: 'champion',
      image: portrait,
    });
    expect(byId('title:Garen')).toEqual({
      id: 'title:Garen',
      name: 'デマーシアの勇士',
      category: 'title',
      image: portrait,
    });
  });

  it('スキルは、1つなら ID にそのまま、分けたときは番号を付ける', () => {
    expect(byId('skill:GarenQ')?.name).toBe('断固たる一撃');
    expect(byId('skill:GarenW2#1')?.name).toBe('カニング');
    expect(byId('skill:GarenW2#2')?.name).toBe('サンダリング');
    expect(byId('skill:GarenQ')?.image).toEqual({ kind: 'spell', file: 'GarenQ.png', version: V });
  });

  it('パッシブは、パッシブの画像を使う', () => {
    expect(byId('passive:Garen')?.image).toEqual({
      kind: 'passive',
      file: 'Garen_Passive.png',
      version: V,
    });
  });

  it('スキンは default を除き、末尾の括弧を外す。画像は番号つきのファイル', () => {
    expect(byId('skin:86000')).toBeUndefined();
    expect(byId('skin:86001')?.image).toEqual({ kind: 'skin', file: 'Garen_1.jpg', version: null });
    expect(byId('skin:86002')?.name).toBe('紅のガレン');
  });
});

describe('extractItems', () => {
  it('<br> より前を名称にし、名称が空のものは除く', () => {
    const entries = extractItems(
      {
        data: {
          '3031': { name: 'インフィニティ エッジ', image: { full: '3031.png' } },
          '9000': {
            name: '<rarityLegendary>乱れ撃ち</rarityLegendary><br>注記',
            image: { full: '9000.png' },
          },
          '9001': { name: '', image: { full: '9001.png' } },
        },
      },
      V,
    );
    expect(entries.map((e) => [e.id, e.name])).toEqual([
      ['item:3031', 'インフィニティ エッジ'],
      ['item:9000', '乱れ撃ち'],
    ]);
    expect(entries[0]?.image).toEqual({ kind: 'item', file: '3031.png', version: V });
  });
});

describe('extractRunes', () => {
  it('系統とルーンの両方を取り出す', () => {
    const entries = extractRunes([
      {
        id: 8100,
        name: '覇道',
        icon: 'perk-images/Styles/7200_Domination.png',
        slots: [
          {
            runes: [
              {
                id: 8112,
                name: '電撃',
                icon: 'perk-images/Styles/Domination/Electrocute/Electrocute.png',
              },
            ],
          },
        ],
      },
    ]);
    expect(entries.map((e) => [e.id, e.name])).toEqual([
      ['rune:8100', '覇道'],
      ['rune:8112', '電撃'],
    ]);
    expect(entries[1]?.image).toEqual({
      kind: 'rune',
      file: 'perk-images/Styles/Domination/Electrocute/Electrocute.png',
      version: null,
    });
  });
});

describe('extractSummonerSpells', () => {
  it('スペルの ID から、ID と画像を作る', () => {
    const entries = extractSummonerSpells(
      {
        data: {
          SummonerFlash: {
            id: 'SummonerFlash',
            name: 'フラッシュ',
            image: { full: 'SummonerFlash.png' },
          },
        },
      },
      V,
    );
    expect(entries).toEqual([
      {
        id: 'summoner-spell:SummonerFlash',
        name: 'フラッシュ',
        category: 'summoner-spell',
        image: { kind: 'spell', file: 'SummonerFlash.png', version: V },
      },
    ]);
  });
});

describe('extractAugments', () => {
  it('オーグメントの番号から、ID と画像を作る', () => {
    const entries = extractAugments({
      augments: [
        {
          id: 93,
          name: 'ウォームアップルーティーン',
          iconSmall: 'assets/ux/cherry/augments/icons/warmuproutine_small.png',
        },
      ],
    });
    expect(entries).toEqual([
      {
        id: 'augment:93',
        name: 'ウォームアップルーティーン',
        category: 'augment',
        image: {
          kind: 'augment',
          file: 'assets/ux/cherry/augments/icons/warmuproutine_small.png',
          version: null,
        },
      },
    ]);
  });
});
