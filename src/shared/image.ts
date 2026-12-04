export const IMAGE_KINDS = [
  'champion',
  'passive',
  'spell',
  'item',
  'skin',
  'rune',
  'augment',
] as const;

export type ImageKind = (typeof IMAGE_KINDS)[number];

/** 画像の指定。URL は持たず、種類とファイル名とバージョンだけを持つ。 */
export interface ImageRef {
  readonly kind: ImageKind;
  readonly file: string;
  /** Data Dragon のバージョン。バージョンで分かれない画像 (スキン、ルーン、オーグメント) は null。 */
  readonly version: string | null;
}

const DATA_DRAGON = 'https://ddragon.leagueoflegends.com/cdn';
const COMMUNITY_DRAGON = 'https://raw.communitydragon.org/latest/game';

/** 画像の指定から URL を組み立てる。 */
export function imageUrl(image: ImageRef): string {
  switch (image.kind) {
    case 'champion':
    case 'passive':
    case 'spell':
    case 'item': {
      if (image.version === null) {
        throw new Error(`バージョンがありません: ${image.kind}/${image.file}`);
      }
      return `${DATA_DRAGON}/${image.version}/img/${image.kind}/${image.file}`;
    }
    case 'skin':
      return `${DATA_DRAGON}/img/champion/loading/${image.file}`;
    case 'rune':
      return `${DATA_DRAGON}/img/${image.file}`;
    case 'augment':
      return `${COMMUNITY_DRAGON}/${image.file}`;
  }
}
