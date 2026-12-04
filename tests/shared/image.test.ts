import { describe, expect, it } from 'vitest';
import { imageUrl } from '../../src/shared/image';

describe('imageUrl', () => {
  it('バージョンで分かれる画像は、バージョンを URL に入れる', () => {
    const v = '16.23.1';
    expect(imageUrl({ kind: 'champion', file: 'Garen.png', version: v })).toBe(
      'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/Garen.png',
    );
    expect(imageUrl({ kind: 'passive', file: 'Garen_Passive.png', version: v })).toBe(
      'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/passive/Garen_Passive.png',
    );
    expect(imageUrl({ kind: 'spell', file: 'GarenQ.png', version: v })).toBe(
      'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/spell/GarenQ.png',
    );
    expect(imageUrl({ kind: 'item', file: '3031.png', version: v })).toBe(
      'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/item/3031.png',
    );
  });

  it('バージョンが必要な画像でバージョンがなければ、エラーにする', () => {
    expect(() => imageUrl({ kind: 'item', file: '3031.png', version: null })).toThrow(
      'バージョンがありません: item/3031.png',
    );
  });

  it('スキンは、バージョンなしの縦長の画像 (loading) にする', () => {
    expect(imageUrl({ kind: 'skin', file: 'Jinx_1.jpg', version: null })).toBe(
      'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/Jinx_1.jpg',
    );
  });

  it('ルーンは、アイコンのパスをそのまま使う', () => {
    const file = 'perk-images/Styles/Domination/Electrocute/Electrocute.png';
    expect(imageUrl({ kind: 'rune', file, version: null })).toBe(
      `https://ddragon.leagueoflegends.com/cdn/img/${file}`,
    );
  });

  it('オーグメントは、CommunityDragon の画像にする', () => {
    const file = 'assets/ux/cherry/augments/icons/warmuproutine_small.png';
    expect(imageUrl({ kind: 'augment', file, version: null })).toBe(
      `https://raw.communitydragon.org/latest/game/${file}`,
    );
  });
});
