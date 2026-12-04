/** 取り込む Data Dragon のバージョン。パッチのあとに、手で更新する。 */
export const DATA_DRAGON_VERSION = '16.23.1';

const DATA_DRAGON = 'https://ddragon.leagueoflegends.com/cdn';

/** 取り込む元データ。ファイル名は `data/raw/` に保存するときの名前。 */
export function sourceUrls(version: string): Record<string, string> {
  return {
    'championFull.json': `${DATA_DRAGON}/${version}/data/ja_JP/championFull.json`,
    'item.json': `${DATA_DRAGON}/${version}/data/ja_JP/item.json`,
    'summoner.json': `${DATA_DRAGON}/${version}/data/ja_JP/summoner.json`,
    'runesReforged.json': `${DATA_DRAGON}/${version}/data/ja_JP/runesReforged.json`,
    'arena.json': 'https://raw.communitydragon.org/latest/cdragon/arena/ja_jp.json',
  };
}

/** リポジトリのルートから見たパス。npm のスクリプトは、ルートで動く。 */
export const PATHS = {
  raw: 'data/raw',
  candidates: 'data/candidates.json',
  readings: 'data/readings.tsv',
  curated: 'data/curated.tsv',
  dictionary: 'data/dictionary.json',
} as const;
