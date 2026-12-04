import type { DictEntry } from '../../src/shared/dictionary';
import type { ImageRef } from '../../src/shared/image';
import { cleanItemName, cleanName, splitSkillName, stripTrailingParens } from './clean';

/** Data Dragon の `championFull.json` のうち、使う部分。 */
export interface ChampionFullSource {
  readonly data: Readonly<
    Record<
      string,
      {
        readonly id: string;
        readonly name: string;
        readonly title: string;
        readonly image: { readonly full: string };
        readonly passive: { readonly name: string; readonly image: { readonly full: string } };
        readonly spells: readonly {
          readonly id: string;
          readonly name: string;
          readonly image: { readonly full: string };
        }[];
        readonly skins: readonly {
          readonly id: string;
          readonly num: number;
          readonly name: string;
        }[];
      }
    >
  >;
}

/** Data Dragon の `item.json` のうち、使う部分。キーはアイテム番号。 */
export interface ItemSource {
  readonly data: Readonly<
    Record<string, { readonly name: string; readonly image: { readonly full: string } }>
  >;
}

/** Data Dragon の `summoner.json` のうち、使う部分。 */
export interface SummonerSource {
  readonly data: Readonly<
    Record<
      string,
      { readonly id: string; readonly name: string; readonly image: { readonly full: string } }
    >
  >;
}

/** Data Dragon の `runesReforged.json` のうち、使う部分。系統の配列。 */
export type RunesSource = readonly {
  readonly id: number;
  readonly name: string;
  readonly icon: string;
  readonly slots: readonly {
    readonly runes: readonly {
      readonly id: number;
      readonly name: string;
      readonly icon: string;
    }[];
  }[];
}[];

/** CommunityDragon の Arena のオーグメント (`arena/ja_jp.json`) のうち、使う部分。 */
export interface AugmentSource {
  readonly augments: readonly {
    readonly id: number;
    readonly name: string;
    readonly iconSmall: string;
  }[];
}

function versioned(
  kind: 'champion' | 'passive' | 'spell' | 'item',
  file: string,
  version: string,
): ImageRef {
  return { kind, file, version };
}

/** チャンピオン、称号、スキル、パッシブ、スキン。 */
export function extractChampionData(source: ChampionFullSource, version: string): DictEntry[] {
  const entries: DictEntry[] = [];
  for (const champion of Object.values(source.data)) {
    const portrait = versioned('champion', champion.image.full, version);
    entries.push({
      id: `champion:${champion.id}`,
      name: cleanName(champion.name),
      category: 'champion',
      image: portrait,
    });
    entries.push({
      id: `title:${champion.id}`,
      name: cleanName(champion.title),
      category: 'title',
      image: portrait,
    });
    for (const spell of champion.spells) {
      const names = splitSkillName(spell.name);
      names.forEach((name, index) => {
        entries.push({
          id: names.length === 1 ? `skill:${spell.id}` : `skill:${spell.id}#${index + 1}`,
          name,
          category: 'skill',
          image: versioned('spell', spell.image.full, version),
        });
      });
    }
    entries.push({
      id: `passive:${champion.id}`,
      name: cleanName(champion.passive.name),
      category: 'passive',
      image: versioned('passive', champion.passive.image.full, version),
    });
    for (const skin of champion.skins) {
      if (skin.num === 0) continue;
      entries.push({
        id: `skin:${skin.id}`,
        name: stripTrailingParens(cleanName(skin.name)),
        category: 'skin',
        image: { kind: 'skin', file: `${champion.id}_${skin.num}.jpg`, version: null },
      });
    }
  }
  return entries.filter((entry) => entry.name !== '');
}

/** アイテム (購入できないものも含む全件)。名称が空のものは除く。 */
export function extractItems(source: ItemSource, version: string): DictEntry[] {
  return Object.entries(source.data)
    .map(([key, item]) => ({
      id: `item:${key}`,
      name: cleanItemName(item.name),
      category: 'item' as const,
      image: versioned('item', item.image.full, version),
    }))
    .filter((entry) => entry.name !== '');
}

/** ルーン (系統の名称を含む)。 */
export function extractRunes(source: RunesSource): DictEntry[] {
  const entries: DictEntry[] = [];
  for (const style of source) {
    entries.push({
      id: `rune:${style.id}`,
      name: cleanName(style.name),
      category: 'rune',
      image: { kind: 'rune', file: style.icon, version: null },
    });
    for (const slot of style.slots) {
      for (const rune of slot.runes) {
        entries.push({
          id: `rune:${rune.id}`,
          name: cleanName(rune.name),
          category: 'rune',
          image: { kind: 'rune', file: rune.icon, version: null },
        });
      }
    }
  }
  return entries.filter((entry) => entry.name !== '');
}

/** サモナースペル (全モード)。 */
export function extractSummonerSpells(source: SummonerSource, version: string): DictEntry[] {
  return Object.values(source.data)
    .map((spell) => ({
      id: `summoner-spell:${spell.id}`,
      name: cleanName(spell.name),
      category: 'summoner-spell' as const,
      image: versioned('spell', spell.image.full, version),
    }))
    .filter((entry) => entry.name !== '');
}

/** Arena のオーグメント。 */
export function extractAugments(source: AugmentSource): DictEntry[] {
  return source.augments
    .map((augment) => ({
      id: `augment:${augment.id}`,
      name: cleanName(augment.name),
      category: 'augment' as const,
      image: { kind: 'augment' as const, file: augment.iconSmall, version: null },
    }))
    .filter((entry) => entry.name !== '');
}
