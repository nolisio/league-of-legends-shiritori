# 辞書パイプライン 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Data Dragon と CommunityDragon の名称から、読みの確認ファイルと辞書ファイルを作る道具 (取込、読みの下書き、辞書の生成) を作る。あわせて、辞書の1件に ID と画像の指定を持たせ、対戦中に名称と画像を表示できるようにする。

**Architecture:** 辞書の型 (`DictEntry`) に `id` と `image` を足し、画像の URL は `imageUrl` で組み立てる (`src/shared/`)。データを整える処理は `scripts/lib/` の純粋な関数にしてテストする。ファイルとネットワークを扱う実行用のスクリプト (`scripts/*.ts`) は、その関数をつなぐだけにする。人が読みを確認する作業は `data/readings.tsv` で行い、確認した語 (status が `ok`) だけが辞書に入る。

**Tech Stack:** TypeScript 6.0.3 (strict)、Vitest 5.1.2、tsx 4.23.15 (スクリプトの実行)、@types/node 22.20.7、@sglkc/kuromoji 1.1.0 (読みの下書き)、npm。Node は 22.12 以上。

## この計画で決めたこと

設計書の6章「対戦中に、回答の名称と画像を表示する」と、ロードマップの計画 2 の最初の項目への答え。

| 項目 | 決めたこと | 理由 |
|---|---|---|
| ID | `分類:元データの番号` (例: `item:3031`、`champion:Garen`、`skin:86001`)。手作業の一覧は `monster:baron-nashor` のように自分で付ける。1つのスキルが「/」で2つに分かれるときは `skill:GarenW2#1`、`#2` | 読みの確認ファイルが、名称ではなく ID で行を引くため。名称は修正で変わることがある |
| 同じ名称の扱い | 同じ分類で同じ名称は、最初の1件にまとめる (辞書の引き方は今のまま) | アイテムには同じ名称が218組ある。別々に残すと、回答のたびに同じ名称が2回出る |
| 画像 | 辞書の1件に `image` を持たせる。中身は、種類・ファイル名・バージョンだけ。URL は `imageUrl` で組み立てる。画像がないものは `null` | 画像の置き場所の規則が、種類ごとに違うため。バージョンは名称ごとに持つので、ゲームから消えた名称も、最後に見たバージョンの画像を指せる |
| 称号の画像 | 持ち主のチャンピオンの画像 | 称号そのものの画像はない |
| スキンの画像 | 縦長の読み込み画面用の画像 (`loading`)。バージョンなし | 小さく表示するのに向く。全バージョンで同じ場所にある |
| 「/」の分割 | **スキルの名称だけ**分ける | スキン名の「K/DA アーリ」のように、「/」が名称の一部のものがあるため (設計書は全分類を分けるとしていたが、これを直す) |
| 読みの下書き | kuromoji で作る。読みが分からない語 (英字など) はそのまま残し、人が直す | 下書きだけで確認済みにしない (CLAUDE.md) |
| 読みの確認ファイル | `data/readings.tsv` (列は `id`、`name`、`reading`、`status`)。読みが複数あるときは「\|」で区切る。status を `ok` にした行だけが辞書に入る | 表計算ソフトで開いて直せる。取り直しても、確認済みの行は消えない |
| 消えた名称 | `data/candidates.json` に前回の候補を残す。今回の取込で見つからなかった名称も消さない | 設計書:「ゲームから消えた名称も、一度収録したら残す」 |
| 画像の保管 | しない (URL を組み立てるだけ) | Riot Games と CommunityDragon の規約の確認が済んでいないため |

## この計画で作らないもの

- **読みの確認作業そのもの** (約2,450語、目安7〜14時間)。人の作業で、この計画のあとに行う。
- **手作業の一覧の中身** (モンスター、ミニオン、建造物、地名)。書式と取込だけを作る。範囲と語数は、設計書の6章の項目のまま残す。
- 頭文字の索引 (計画 3)、辞書の Worker への配置 (計画 3 以降)。

## Global Constraints

設計書 (`docs/superpowers/specs/2026-12-01-lol-shiritori-design.md`) の3章と `CLAUDE.md` から。すべてのタスクに適用する。

- 漢字や英数字を含む名称は、人が読みを確認した語だけを収録する。自動の下書きを確認済みにしない。かなだけの名称は、そのまま読みにする。
- 生成したファイル (`data/candidates.json`、`data/dictionary.json`) は手で編集しない。読みは `data/readings.tsv`、手作業の名称は `data/curated.tsv` を直して、再生成する。
- アイテム名は `<br>` より前を名称とし、装飾タグを取り除く。
- スキン名末尾の括弧 (色違いなど) は外して統合する。スキンの `default` は除く。
- ゲームから消えた名称も、一度収録したら残す。
- 1語に複数の読みを登録できる。
- 公開は、対象の全分類で未確認の語がゼロになってから。`npm run dict:build -- --strict` が、その検査になる。
- 辞書はブラウザに配らない。`src/shared/image.ts` と `src/shared/dictionary.ts` は、ブラウザ・Workers・Node のどこでも動くようにする (`tsconfig.json` の `types` は空のまま)。Node の機能 (`node:fs` など) を使ってよいのは `scripts/*.ts` だけで、`scripts/lib/` は使わない (テストが `types` 空の設定で型検査されるため)。
- 画像はコピーして保管しない。
- 言語は TypeScript (strict)。パッケージ管理は npm。
- ブランチは git flow に従う (`feature/*` を `develop` から切り、PR で `develop` へ。merge commit)。コミットは `git-commit` スキルの手順に従う。作成者は noreply アドレス。

> コミットメッセージの末尾には、`git-commit` スキルが共同作成者の行を加える。この計画のコミット手順には、メッセージ本文だけを書く。

---

## ファイル構成

| ファイル | 役割 |
|---|---|
| `src/shared/image.ts` (新) | 画像の指定 (`ImageRef`) と、URL を組み立てる `imageUrl` |
| `src/shared/dictionary.ts` (変更) | `DictEntry` に `id` と `image` を足す |
| `scripts/tsconfig.json` (新) | スクリプト用の型検査の設定 (Node の型を使う) |
| `scripts/lib/clean.ts` (新) | 名称の整形 (タグ、`<br>`、「/」、括弧) |
| `scripts/lib/candidates.ts` (新) | 同じ名称のまとめ、前回の候補との合成 |
| `scripts/lib/extract.ts` (新) | 元データ (JSON) から候補を取り出す |
| `scripts/lib/tsv.ts` (新) | TSV の読み書き |
| `scripts/lib/curated.ts` (新) | 手作業の一覧 (`data/curated.tsv`) の読み込み |
| `scripts/lib/readings.ts` (新) | 読みの確認ファイル (`data/readings.tsv`) の読み書き、下書き、更新 |
| `scripts/lib/build.ts` (新) | 候補と読みから辞書の行を作る、集計、ファイルの書式 |
| `scripts/config.ts` (新) | 取り込むバージョン、元データの URL、ファイルのパス |
| `scripts/fetch-sources.ts` (新) | `npm run dict:fetch`。元データを取得し、候補を作る |
| `scripts/draft-readings.ts` (新) | `npm run dict:draft`。読みの下書きを足す |
| `scripts/build-dictionary.ts` (新) | `npm run dict:build`。辞書を生成する |
| `data/curated.tsv` (新) | 手作業の一覧 (最初は見出しだけ) |
| `data/candidates.json`、`data/readings.tsv`、`data/dictionary.json` (生成) | 候補、読みの確認、辞書 |
| `tests/shared/fixtures.ts` (新) | テスト用の辞書の行を作る関数 |
| `tests/shared/image.test.ts` (新)、`tests/scripts/*.test.ts` (新) | 上のテスト |

---

### Task 1: 辞書に ID と画像を持たせる

**Files:**
- Create: `src/shared/image.ts`
- Create: `tests/shared/fixtures.ts`
- Create: `tests/shared/image.test.ts`
- Modify: `src/shared/dictionary.ts`
- Modify: `tests/shared/dictionary.test.ts`
- Modify: `tests/shared/answer.test.ts`

**Interfaces:**
- Consumes: 計画 1 の `Category`、`DictEntry`、`DictRow`、`createDictionary`、`judgeAnswer`。
- Produces:
  - `IMAGE_KINDS`、`ImageKind`、`ImageRef { kind; file; version: string | null }`、`imageUrl(image: ImageRef): string` (`src/shared/image.ts`)
  - `DictEntry` が `{ id: string; name: string; category: Category; image: ImageRef | null }` になる。`DictRow` はこれに `reading` を足したもの。
  - テスト用: `row(reading, name, category): DictRow`、`entry(name, category): DictEntry` (`tests/shared/fixtures.ts`。ID は `分類:名称`、画像は `null`)

- [ ] **Step 1: 作業ブランチを切る**

```bash
git switch develop && git pull
git switch -c feature/dictionary-pipeline
```

Expected: `Switched to a new branch 'feature/dictionary-pipeline'`

- [ ] **Step 2: 失敗するテストを書く**

`tests/shared/fixtures.ts` (テストの補助。`*.test.ts` ではないので、単独では実行されない):

```ts
import type { Category, DictEntry, DictRow } from '../../src/shared/dictionary';

/** テスト用の辞書の行。ID は「分類:名称」、画像はなし。 */
export function row(reading: string, name: string, category: Category): DictRow {
  return { id: `${category}:${name}`, reading, name, category, image: null };
}

/** `row` で作った行が、辞書から返されるときの形。 */
export function entry(name: string, category: Category): DictEntry {
  return { id: `${category}:${name}`, name, category, image: null };
}
```

`tests/shared/image.test.ts`:

```ts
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
```

`tests/shared/dictionary.test.ts` を、次の内容に置き換える (辞書の行を `row` で作り、ID と画像の確認を足す):

```ts
import { describe, expect, it } from 'vitest';
import { createDictionary } from '../../src/shared/dictionary';
import { entry, row } from './fixtures';

describe('createDictionary', () => {
  it('読みから名称と分類を引ける', () => {
    const dict = createDictionary([row('ガレン', 'ガレン', 'champion')]);
    expect(dict.lookup('ガレン')).toEqual([entry('ガレン', 'champion')]);
  });

  it('ID と画像も返す', () => {
    const image = { kind: 'item', file: '3031.png', version: '16.23.1' } as const;
    const dict = createDictionary([
      {
        id: 'item:3031',
        reading: 'インフィニティエッジ',
        name: 'インフィニティ エッジ',
        category: 'item',
        image,
      },
    ]);
    expect(dict.lookup('インフィニティエッジ')).toEqual([
      { id: 'item:3031', name: 'インフィニティ エッジ', category: 'item', image },
    ]);
  });

  it('登録する読みを整える (ひらがなで書いても引ける)', () => {
    const dict = createDictionary([row('がれん', 'ガレン', 'champion')]);
    expect(dict.lookup('ガレン')).toHaveLength(1);
  });

  it('1つの名称に複数の読みを登録できる', () => {
    const dict = createDictionary([
      row('ビーエフソード', 'B. F. ソード', 'item'),
      row('ビッグフォースソード', 'B. F. ソード', 'item'),
    ]);
    expect(dict.lookup('ビーエフソード')).toHaveLength(1);
    expect(dict.lookup('ビッグフォースソード')).toHaveLength(1);
  });

  it('同じ読みの別の名称や分類は、すべて返す', () => {
    const dict = createDictionary([
      row('ジンクス', 'ジンクス', 'champion'),
      row('ジンクス', 'ジンクス', 'skin'),
    ]);
    expect(dict.lookup('ジンクス')).toEqual([
      entry('ジンクス', 'champion'),
      entry('ジンクス', 'skin'),
    ]);
  });

  it('同じ読み・名称・分類は、最初の1件にまとめる', () => {
    const dict = createDictionary([
      { ...row('ジンクス', 'ジンクス', 'skin'), id: 'skin:222001' },
      { ...row('じんくす', 'ジンクス', 'skin'), id: 'skin:222002' },
    ]);
    expect(dict.lookup('ジンクス')).toEqual([
      { id: 'skin:222001', name: 'ジンクス', category: 'skin', image: null },
    ]);
  });

  it('ない読みは空を返す', () => {
    const dict = createDictionary([]);
    expect(dict.lookup('ガレン')).toEqual([]);
  });

  it('読みが空の行はエラーにする', () => {
    expect(() => createDictionary([row('・', '不明', 'item')])).toThrow('読みが空です: 不明');
  });
});
```

`tests/shared/answer.test.ts` を、次の内容に置き換える (辞書の行を `row` で作り、期待値を `entry` で書く。回答の判定のテストの中身は変わらない):

```ts
import { describe, expect, it } from 'vitest';
import { MAX_ANSWER_LENGTH, judgeAnswer } from '../../src/shared/answer';
import { createDictionary } from '../../src/shared/dictionary';
import { entry, row } from './fixtures';

const dictionary = createDictionary([
  row('ガレン', 'ガレン', 'champion'),
  row('ジンクス', 'ジンクス', 'champion'),
  row('ジンクス', 'ジンクス', 'skin'),
  row('ブラッドサースター', 'ブラッドサースター', 'item'),
  row('ジャー', 'ジャー', 'item'),
]);

const none: ReadonlySet<string> = new Set();

describe('judgeAnswer', () => {
  it('有効な回答は、読みと該当する名称と次の頭文字を返す', () => {
    expect(judgeAnswer('ジンクス', 'ジ', none, dictionary)).toEqual({
      kind: 'valid',
      reading: 'ジンクス',
      entries: [entry('ジンクス', 'champion'), entry('ジンクス', 'skin')],
      nextHead: 'ス',
      endsWithN: false,
    });
  });

  it('ひらがなで入力しても有効', () => {
    const verdict = judgeAnswer('じんくす', 'ジ', none, dictionary);
    expect(verdict.kind).toBe('valid');
  });

  it('語尾の長音は直前の文字を次の頭文字にする', () => {
    const verdict = judgeAnswer('ブラッドサースター', 'ブ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', nextHead: 'タ', endsWithN: false });
  });

  it('語尾の長音のあとの小文字は大文字に直す', () => {
    const verdict = judgeAnswer('ジャー', 'ジ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', nextHead: 'ヤ' });
  });

  it('「ン」で終わる回答は有効で、endsWithN が true', () => {
    const verdict = judgeAnswer('ガレン', 'ガ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', nextHead: 'ン', endsWithN: true });
  });

  it('記号だけの入力は empty', () => {
    expect(judgeAnswer('！！！', 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'empty',
    });
    expect(judgeAnswer('', 'ガ', none, dictionary)).toEqual({ kind: 'invalid', reason: 'empty' });
  });

  it('頭文字が違うときは wrong_head', () => {
    expect(judgeAnswer('ジンクス', 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'wrong_head',
    });
  });

  it('辞書にないときは not_in_dictionary', () => {
    expect(judgeAnswer('ガリオ', 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'not_in_dictionary',
    });
  });

  it('使用済みのときは already_used', () => {
    const used = new Set(['ジンクス']);
    expect(judgeAnswer('ジンクス', 'ジ', used, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'already_used',
    });
  });

  it('頭文字が違うことを、辞書にないことより先に伝える', () => {
    expect(judgeAnswer('ガリオ', 'ジ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'wrong_head',
    });
  });

  it('辞書にないことを、使用済みより先に伝える', () => {
    const used = new Set(['ガリオ']);
    expect(judgeAnswer('ガリオ', 'ガ', used, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'not_in_dictionary',
    });
  });

  it('見えない文字が混じっていても、同じ回答として扱う', () => {
    const verdict = judgeAnswer('\u200Bガ\u200Bレン', 'ガ', none, dictionary);
    expect(verdict).toMatchObject({ kind: 'valid', reading: 'ガレン' });
  });

  it('長すぎる入力は、整える前に too_long にする', () => {
    const long = 'ガ'.repeat(MAX_ANSWER_LENGTH + 1);
    expect(judgeAnswer(long, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'too_long',
    });
  });

  it('上限ちょうどの長さは、長さの理由では無効にしない', () => {
    const atLimit = 'ガ'.repeat(MAX_ANSWER_LENGTH);
    expect(judgeAnswer(atLimit, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'not_in_dictionary',
    });
  });

  it('展開されて長くなる文字も、整える前の長さで止める', () => {
    const expanding = '\uFDFA'.repeat(MAX_ANSWER_LENGTH + 1);
    expect(judgeAnswer(expanding, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'too_long',
    });
  });

  it('too_long を、empty より先に伝える', () => {
    const longSpaces = ' '.repeat(MAX_ANSWER_LENGTH + 1);
    expect(judgeAnswer(longSpaces, 'ガ', none, dictionary)).toEqual({
      kind: 'invalid',
      reason: 'too_long',
    });
  });
});
```

- [ ] **Step 3: 失敗することを確認する**

Run: `npx vitest run tests/shared`

Expected: FAIL。`tests/shared/image.test.ts` は `Cannot find module '../../src/shared/image'` で読み込めない。`dictionary.test.ts` と `answer.test.ts` は、辞書が返す 1 件に `id` と `image` がないため、5件が失敗する (`Tests  5 failed | 41 passed (46)`)。

- [ ] **Step 4: 実装する**

`src/shared/image.ts`:

```ts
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
```

`src/shared/dictionary.ts` を、次の内容に置き換える:

```ts
import type { ImageRef } from './image';
import { normalizeReading } from './kana';

export const CATEGORIES = [
  'champion',
  'title',
  'skill',
  'passive',
  'item',
  'skin',
  'rune',
  'summoner-spell',
  'augment',
  'monster',
  'minion',
  'structure',
  'region',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** 辞書の1件。ID、正式名称、分類、画像。 */
export interface DictEntry {
  /** 分類と元データの番号を合わせた、変わらない ID (例: `item:3031`)。読みの確認ファイルが、これで行を引く。 */
  readonly id: string;
  readonly name: string;
  readonly category: Category;
  /** 表示する画像。ないときは null。 */
  readonly image: ImageRef | null;
}

/** 辞書の元になる1行。1つの名称に複数の読みがあるときは、読みごとに1行ずつ書く。 */
export interface DictRow extends DictEntry {
  readonly reading: string;
}

export interface Dictionary {
  /** 整えた読み (normalizeReading の結果) に一致する名称。なければ空。 */
  lookup(normalizedReading: string): readonly DictEntry[];
}

/** 行から辞書を作る。読みは整えてから登録する。同じ読みの同じ名称と分類は1件にまとめる。 */
export function createDictionary(rows: readonly DictRow[]): Dictionary {
  const byReading = new Map<string, DictEntry[]>();

  for (const row of rows) {
    const key = normalizeReading(row.reading);
    if (key === '') {
      throw new Error(`読みが空です: ${row.name}`);
    }
    const entries = byReading.get(key) ?? [];
    const exists = entries.some((e) => e.name === row.name && e.category === row.category);
    if (!exists) {
      entries.push({ id: row.id, name: row.name, category: row.category, image: row.image });
    }
    byReading.set(key, entries);
  }

  return {
    lookup: (normalizedReading) => byReading.get(normalizedReading) ?? [],
  };
}
```

- [ ] **Step 5: 通ることを確認する**

Run: `npm run typecheck && npm run lint && npm test`

Expected: すべて成功。テストは 4 ファイル、**51件** (`kana` 22、`answer` 16、`dictionary` 8、`image` 5)。

- [ ] **Step 6: コミットする**

```bash
git add src/shared/image.ts src/shared/dictionary.ts tests/shared/fixtures.ts tests/shared/image.test.ts tests/shared/dictionary.test.ts tests/shared/answer.test.ts
git commit -m "feat: 辞書の1件に ID と画像の指定を持たせる"
```

---

### Task 2: スクリプトの土台と、名称の整形

**Files:**
- Create: `scripts/tsconfig.json`
- Create: `scripts/lib/clean.ts`
- Create: `tests/scripts/clean.test.ts`
- Modify: `package.json`、`package-lock.json` (依存とスクリプト)

**Interfaces:**
- Consumes: なし。
- Produces (`scripts/lib/clean.ts`):
  - `cleanName(raw: string): string` — タグを取り除き、空白を1つにまとめ、前後を取る
  - `cleanItemName(raw: string): string` — `<br>` より前だけを整える
  - `splitSkillName(raw: string): string[]` — 「/」で分ける
  - `stripTrailingParens(name: string): string` — 末尾の括弧を外す。括弧しかないときは元の名称

- [ ] **Step 1: 依存を入れ、型検査をスクリプトにも広げる**

```bash
npm install --save-dev --save-exact tsx@4.23.15 @types/node@22.20.7
npm pkg set scripts.typecheck="tsc --noEmit && tsc --noEmit -p scripts"
```

`scripts/tsconfig.json` (ルートの設定を引き継ぎ、スクリプトだけ Node の型を使う。ESLint もこの設定で `scripts/` を読む):

```json
{
  "extends": "../tsconfig.json",
  "compilerOptions": {
    "types": ["node"]
  },
  "include": ["."]
}
```

- [ ] **Step 2: 失敗するテストを書く**

`tests/scripts/clean.test.ts`:

```ts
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
```

- [ ] **Step 3: 失敗することを確認する**

Run: `npx vitest run tests/scripts/clean.test.ts`

Expected: FAIL (`Cannot find module '../../scripts/lib/clean'`)。

- [ ] **Step 4: 実装する**

`scripts/lib/clean.ts`:

```ts
const TAG = /<[^>]*>/g;
const LINE_BREAK = /<br\s*\/?>/i;

/** 名称を整える。装飾タグを取り除き、空白を1つにまとめ、前後の空白を取る。 */
export function cleanName(raw: string): string {
  return raw.replace(TAG, '').replace(/\s+/g, ' ').trim();
}

/** アイテム名。`<br>` より前だけを名称とする (後ろは価格などの注記)。 */
export function cleanItemName(raw: string): string {
  const head = raw.split(LINE_BREAK)[0] ?? '';
  return cleanName(head);
}

/** スキルの名称。「/」で2つの名称が並ぶものは分ける (例: 変形するスキル)。 */
export function splitSkillName(raw: string): string[] {
  return cleanName(raw)
    .split('/')
    .map((part) => part.trim())
    .filter((part) => part !== '');
}

/**
 * スキン名の末尾の括弧 (色違いなど) を外す。
 * 括弧のほかに何も残らないときは、元の名称を返す。
 */
export function stripTrailingParens(name: string): string {
  const stripped = name.replace(/\s*[(（][^()（）]*[)）]\s*$/u, '').trim();
  return stripped === '' ? name : stripped;
}
```

- [ ] **Step 5: 通ることを確認する**

Run: `npm run typecheck && npm run lint && npm test`

Expected: すべて成功。テストは **64件** (`clean` が13件増える)。

- [ ] **Step 6: コミットする**

```bash
git add package.json package-lock.json scripts/tsconfig.json scripts/lib/clean.ts tests/scripts/clean.test.ts
git commit -m "chore: スクリプトの型検査を足し、名称の整形を追加"
```

---

### Task 3: 候補の取り出し

**Files:**
- Create: `scripts/lib/candidates.ts`
- Create: `scripts/lib/extract.ts`
- Create: `tests/scripts/candidates.test.ts`
- Create: `tests/scripts/extract.test.ts`

**Interfaces:**
- Consumes: Task 1 の `DictEntry`、`ImageRef`。Task 2 の `cleanName`、`cleanItemName`、`splitSkillName`、`stripTrailingParens`。テスト用の `entry` (`tests/shared/fixtures.ts`)。
- Produces:
  - `dedupeByName(entries: readonly DictEntry[]): DictEntry[]` — 同じ分類で同じ名称は最初の1件
  - `mergeSnapshots(previous, fresh): DictEntry[]` — 今回の候補のあとに、前回だけにある候補を足す
  - `extractChampionData(source: ChampionFullSource, version: string): DictEntry[]` — チャンピオン、称号、スキル、パッシブ、スキン
  - `extractItems(source: ItemSource, version): DictEntry[]`、`extractRunes(source: RunesSource): DictEntry[]`、`extractSummonerSpells(source: SummonerSource, version): DictEntry[]`、`extractAugments(source: AugmentSource): DictEntry[]`
  - 元データの型: `ChampionFullSource`、`ItemSource`、`SummonerSource`、`RunesSource`、`AugmentSource` (使う項目だけ)

- [ ] **Step 1: 失敗するテストを書く**

`tests/scripts/candidates.test.ts`:

```ts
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
```

`tests/scripts/extract.test.ts`:

```ts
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
```

- [ ] **Step 2: 失敗することを確認する**

Run: `npx vitest run tests/scripts/candidates.test.ts tests/scripts/extract.test.ts`

Expected: FAIL (どちらも、モジュールが見つからない)。

- [ ] **Step 3: 実装する**

`scripts/lib/candidates.ts`:

```ts
import type { DictEntry } from '../../src/shared/dictionary';

/**
 * 同じ分類で同じ名称の候補を、最初の1件にまとめる。
 * スキンの色違いを統合するときも、これを使う (括弧を外すと、基本のスキンと同じ名称になる)。
 */
export function dedupeByName(entries: readonly DictEntry[]): DictEntry[] {
  const seen = new Set<string>();
  const result: DictEntry[] = [];
  for (const entry of entries) {
    const key = `${entry.category}\u0000${entry.name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result;
}

/**
 * 新しく取り込んだ候補に、前回あって今回ない候補を足す。
 * ゲームから消えた名称も、一度収録したら残すため。同じ ID は新しい方を使う。
 */
export function mergeSnapshots(
  previous: readonly DictEntry[],
  fresh: readonly DictEntry[],
): DictEntry[] {
  const freshIds = new Set(fresh.map((entry) => entry.id));
  return [...fresh, ...previous.filter((entry) => !freshIds.has(entry.id))];
}
```

`scripts/lib/extract.ts`:

```ts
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
```

- [ ] **Step 4: 通ることを確認する**

Run: `npm run typecheck && npm run lint && npm test`

Expected: すべて成功。テストは **76件** (`candidates` 4件と `extract` 8件が増える)。

- [ ] **Step 5: コミットする**

```bash
git add scripts/lib/candidates.ts scripts/lib/extract.ts tests/scripts/candidates.test.ts tests/scripts/extract.test.ts
git commit -m "feat: 元データから辞書の候補を取り出す"
```

---

### Task 4: TSV、手作業の一覧、読みの確認ファイル

**Files:**
- Create: `scripts/lib/tsv.ts`
- Create: `scripts/lib/curated.ts`
- Create: `scripts/lib/readings.ts`
- Create: `tests/scripts/tsv.test.ts`
- Create: `tests/scripts/curated.test.ts`
- Create: `tests/scripts/readings.test.ts`

**Interfaces:**
- Consumes: Task 1 の `DictEntry`、`DictRow`、`Category`。計画 1 の `normalizeReading`。
- Produces:
  - `parseTsv(text): string[][]`、`serializeTsv(rows): string` (`tsv.ts`)。`parseTsv` は空行と `#` で始まる行を読み飛ばす。
  - `CURATED_CATEGORIES`、`CURATED_HEADER`、`parseCurated(text): DictRow[]` (`curated.ts`)
  - `ReadingRow { id; name; reading; status: 'draft' | 'ok' }`、`READINGS_HEADER`、`isKanaReading(reading): boolean`、`needsReview(name): boolean`、`Tokenize`、`draftReading(name, tokenize): string`、`parseReadings(text): ReadingRow[]`、`serializeReadings(rows): string`、`updateReadings(existing, candidates, tokenize): ReadingRow[]` (`readings.ts`)

- [ ] **Step 1: 失敗するテストを書く**

`tests/scripts/tsv.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { parseTsv, serializeTsv } from '../../scripts/lib/tsv';

describe('parseTsv', () => {
  it('タブで列に分け、空行と # の行は読み飛ばす', () => {
    expect(parseTsv('# 注釈\na\tb\n\nc\td\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });
});

describe('serializeTsv', () => {
  it('行をタブと改行でつなぎ、最後に改行を付ける', () => {
    expect(
      serializeTsv([
        ['a', 'b'],
        ['c', 'd'],
      ]),
    ).toBe('a\tb\nc\td\n');
  });

  it('セルにタブや改行があるとエラーにする', () => {
    expect(() => serializeTsv([['a\tb']])).toThrow('セルにタブか改行があります');
    expect(() => serializeTsv([['a\nb']])).toThrow('セルにタブか改行があります');
  });
});
```

`tests/scripts/curated.test.ts`:

```ts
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
```

`tests/scripts/readings.test.ts`:

```ts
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
```

- [ ] **Step 2: 失敗することを確認する**

Run: `npx vitest run tests/scripts/tsv.test.ts tests/scripts/curated.test.ts tests/scripts/readings.test.ts`

Expected: FAIL (3ファイルとも、モジュールが見つからない)。

- [ ] **Step 3: 実装する**

`scripts/lib/tsv.ts`:

```ts
/** TSV を行と列に分ける。空行と、`#` で始まる行は読み飛ばす。 */
export function parseTsv(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t'));
}

/** 行と列から TSV を作る。セルにタブや改行があるとエラーにする。 */
export function serializeTsv(rows: readonly (readonly string[])[]): string {
  const lines = rows.map((cells) => {
    for (const cell of cells) {
      if (/[\t\r\n]/.test(cell)) throw new Error(`セルにタブか改行があります: ${cell}`);
    }
    return cells.join('\t');
  });
  return `${lines.join('\n')}\n`;
}
```

`scripts/lib/curated.ts`:

```ts
import type { Category, DictRow } from '../../src/shared/dictionary';
import { parseTsv } from './tsv';

/** 手作業の一覧で扱う分類。公式データにないものだけ。 */
export const CURATED_CATEGORIES = ['monster', 'minion', 'structure', 'region'] as const;

export const CURATED_HEADER = ['id', 'category', 'name', 'reading'] as const;

function isCuratedCategory(value: string): value is Category {
  return (CURATED_CATEGORIES as readonly string[]).includes(value);
}

/**
 * 手作業の一覧 (`data/curated.tsv`) を、辞書の行にする。
 * 列は id、category、name、reading。読みは人が書いたものなので、確認済みとして扱う。
 * 読みが複数あるときは「|」で区切る。画像はなし。
 */
export function parseCurated(text: string): DictRow[] {
  const [header, ...lines] = parseTsv(text);
  if (header === undefined || header.join('\t') !== CURATED_HEADER.join('\t')) {
    throw new Error(`見出し行が違います。次の列にしてください: ${CURATED_HEADER.join(', ')}`);
  }

  const seen = new Set<string>();
  const rows: DictRow[] = [];
  for (const [index, cells] of lines.entries()) {
    const label = `${index + 2}行目`;
    const [id, category, name, reading] = cells;
    if (id === undefined || category === undefined || name === undefined || reading === undefined) {
      throw new Error(`${label}: 列が足りません`);
    }
    if (!isCuratedCategory(category)) {
      throw new Error(
        `${label}: 分類は ${CURATED_CATEGORIES.join(', ')} のどれかです: ${category}`,
      );
    }
    if (!id.startsWith(`${category}:`)) {
      throw new Error(`${label}: id は「${category}:」で始めてください: ${id}`);
    }
    if (seen.has(id)) throw new Error(`${label}: id が重複しています: ${id}`);
    seen.add(id);

    const readings = reading
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part !== '');
    if (name.trim() === '' || readings.length === 0) {
      throw new Error(`${label}: name と reading は必須です`);
    }
    for (const r of readings) {
      rows.push({ id, name: name.trim(), category, image: null, reading: r });
    }
  }
  return rows;
}
```

`scripts/lib/readings.ts`:

```ts
import type { DictEntry } from '../../src/shared/dictionary';
import { normalizeReading } from '../../src/shared/kana';
import { parseTsv, serializeTsv } from './tsv';

/** 読みの確認ファイル (`data/readings.tsv`) の1行。 */
export interface ReadingRow {
  readonly id: string;
  /** 下書きを作ったときの名称。名称が変わったら、読みを確認し直すために使う。 */
  readonly name: string;
  /** 読み。複数あるときは「|」で区切る。 */
  readonly reading: string;
  /** `draft` は未確認、`ok` は人が確認した。 */
  readonly status: 'draft' | 'ok';
}

export const READINGS_HEADER = ['id', 'name', 'reading', 'status'] as const;

const KANA_ONLY = /^[ァ-ヺー]+$/u;

/** かな (ひらがな、カタカナ、長音) だけの読みか。「・」、空白、記号は無視する。 */
export function isKanaReading(reading: string): boolean {
  return KANA_ONLY.test(normalizeReading(reading));
}

/** 名称がかなだけなら、そのまま読みにできる。そうでなければ、人が読みを確認する。 */
export function needsReview(name: string): boolean {
  return !isKanaReading(name);
}

/** 形態素解析の結果のうち、使う部分。`reading` は、読みが分からないとき null。 */
export type Tokenize = (
  text: string,
) => readonly { readonly surface: string; readonly reading: string | null }[];

/** 読みの下書き。読みが分からない語 (英字など) は、そのまま残す。人が直す。 */
export function draftReading(name: string, tokenize: Tokenize): string {
  return tokenize(name)
    .map((token) =>
      token.reading === null || token.reading === '*' ? token.surface : token.reading,
    )
    .join('')
    .replace(/\s+/g, '');
}

export function parseReadings(text: string): ReadingRow[] {
  const [header, ...lines] = parseTsv(text);
  if (header === undefined || header.join('\t') !== READINGS_HEADER.join('\t')) {
    throw new Error(`見出し行が違います。次の列にしてください: ${READINGS_HEADER.join(', ')}`);
  }
  return lines.map((cells, index) => {
    const [id, name, reading, status] = cells;
    if (id === undefined || name === undefined || reading === undefined) {
      throw new Error(`${index + 2}行目: 列が足りません`);
    }
    if (status !== 'draft' && status !== 'ok') {
      throw new Error(`${index + 2}行目: status は draft か ok です: ${status ?? ''}`);
    }
    return { id, name, reading, status };
  });
}

export function serializeReadings(rows: readonly ReadingRow[]): string {
  return serializeTsv([
    [...READINGS_HEADER],
    ...rows.map((row) => [row.id, row.name, row.reading, row.status]),
  ]);
}

/**
 * 候補に合わせて、読みの確認ファイルを更新する。
 * - 確認が必要な名称で、まだ行がないものは、下書きを足す (draft)。
 * - 行があって名称が同じなら、そのまま残す (確認済みの読みを消さない)。
 * - 行があって名称が変わったなら、下書きを作り直して draft に戻す。
 * - 候補にない ID の行 (ゲームから消えたもの) は、そのまま残す。
 * 結果は ID の順に並べる。
 */
export function updateReadings(
  existing: readonly ReadingRow[],
  candidates: readonly DictEntry[],
  tokenize: Tokenize,
): ReadingRow[] {
  const byId = new Map(existing.map((row) => [row.id, row]));
  for (const candidate of candidates) {
    if (!needsReview(candidate.name)) continue;
    const current = byId.get(candidate.id);
    if (current?.name === candidate.name) continue;
    byId.set(candidate.id, {
      id: candidate.id,
      name: candidate.name,
      reading: draftReading(candidate.name, tokenize),
      status: 'draft',
    });
  }
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
```

- [ ] **Step 4: 通ることを確認する**

Run: `npm run typecheck && npm run lint && npm test`

Expected: すべて成功。テストは **99件** (`tsv` 3件、`curated` 8件、`readings` 12件が増える)。

- [ ] **Step 5: コミットする**

```bash
git add scripts/lib/tsv.ts scripts/lib/curated.ts scripts/lib/readings.ts tests/scripts/tsv.test.ts tests/scripts/curated.test.ts tests/scripts/readings.test.ts
git commit -m "feat: 手作業の一覧と読みの確認ファイルの読み書きを追加"
```

---

### Task 5: 辞書の行を作る

**Files:**
- Create: `scripts/lib/build.ts`
- Create: `tests/scripts/build.test.ts`

**Interfaces:**
- Consumes: Task 3 の `dedupeByName`。Task 4 の `ReadingRow`、`needsReview`、`isKanaReading`。Task 1 の `createDictionary` (テストで、作った行から辞書を作れることの確認に使う)。
- Produces (`scripts/lib/build.ts`):
  - `buildRows(input: { candidates; readings; curated }): BuildResult` — `BuildResult` は `{ rows: DictRow[]; report: CategoryReport[]; unverified: DictEntry[]; errors: string[] }`
  - `CategoryReport { category; total; auto; verified; unverified }`
  - `formatReport(report): string`
  - `formatListFile(key: 'entries' | 'rows', ddragonVersion: string, items: readonly object[]): string` — 1件1行の JSON

- [ ] **Step 1: 失敗するテストを書く**

`tests/scripts/build.test.ts`:

```ts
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
```

- [ ] **Step 2: 失敗することを確認する**

Run: `npx vitest run tests/scripts/build.test.ts`

Expected: FAIL (`Cannot find module '../../scripts/lib/build'`)。

- [ ] **Step 3: 実装する**

`scripts/lib/build.ts`:

```ts
import type { Category, DictEntry, DictRow } from '../../src/shared/dictionary';
import { dedupeByName } from './candidates';
import { isKanaReading, needsReview, type ReadingRow } from './readings';

export interface BuildInput {
  readonly candidates: readonly DictEntry[];
  readonly readings: readonly ReadingRow[];
  /** 手作業の一覧の行 (読みは確認済み)。 */
  readonly curated: readonly DictRow[];
}

export interface CategoryReport {
  readonly category: Category;
  readonly total: number;
  /** かなだけの名称で、名称をそのまま読みにしたもの。 */
  readonly auto: number;
  /** 人が読みを確認したもの (手作業の一覧を含む)。 */
  readonly verified: number;
  /** 読みが未確認で、辞書に入らないもの。 */
  readonly unverified: number;
}

export interface BuildResult {
  readonly rows: DictRow[];
  readonly report: CategoryReport[];
  /** 未確認の名称。公開前に、これをゼロにする。 */
  readonly unverified: DictEntry[];
  /** 確認済みなのに読みがおかしい行。 */
  readonly errors: string[];
}

/**
 * 候補、読みの確認ファイル、手作業の一覧から、辞書の行を作る。
 * 辞書に入るのは、かなだけの名称と、人が確認した読み (status が ok) だけ。
 */
export function buildRows(input: BuildInput): BuildResult {
  const readingsById = new Map(input.readings.map((row) => [row.id, row]));
  const rows: DictRow[] = [];
  const unverified: DictEntry[] = [];
  const errors: string[] = [];
  const counts = new Map<
    Category,
    { total: number; auto: number; verified: number; unverified: number }
  >();
  const countsOf = (category: Category) => {
    const found = counts.get(category) ?? { total: 0, auto: 0, verified: 0, unverified: 0 };
    counts.set(category, found);
    return found;
  };

  for (const entry of dedupeByName(input.candidates)) {
    const count = countsOf(entry.category);
    count.total += 1;

    if (!needsReview(entry.name)) {
      rows.push({ ...entry, reading: entry.name });
      count.auto += 1;
      continue;
    }

    const row = readingsById.get(entry.id);
    if (row?.status !== 'ok' || row.name !== entry.name) {
      unverified.push(entry);
      count.unverified += 1;
      continue;
    }

    const readings = row.reading
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part !== '');
    const bad = readings.find((reading) => !isKanaReading(reading));
    if (readings.length === 0 || bad !== undefined) {
      errors.push(`${entry.id} ${entry.name}: 読みにかな以外が含まれるか、空です (${row.reading})`);
      unverified.push(entry);
      count.unverified += 1;
      continue;
    }
    for (const reading of readings) rows.push({ ...entry, reading });
    count.verified += 1;
  }

  for (const row of input.curated) {
    rows.push(row);
  }
  const curatedIds = new Set<string>();
  for (const row of input.curated) {
    if (curatedIds.has(row.id)) continue;
    curatedIds.add(row.id);
    const count = countsOf(row.category);
    count.total += 1;
    count.verified += 1;
  }

  const report = [...counts.entries()].map(([category, count]) => ({ category, ...count }));
  return { rows, report, unverified, errors };
}

/** 集計を、表にして文字列にする。 */
export function formatReport(report: readonly CategoryReport[]): string {
  const lines = report.map(
    (r) =>
      `${r.category.padEnd(16)} 全体 ${String(r.total).padStart(5)}  自動 ${String(r.auto).padStart(5)}  確認済み ${String(r.verified).padStart(5)}  未確認 ${String(r.unverified).padStart(5)}`,
  );
  const unverified = report.reduce((sum, r) => sum + r.unverified, 0);
  return `${lines.join('\n')}\n未確認の合計: ${unverified}\n`;
}

/** `{"ddragonVersion": ..., "<key>": [...]}` を、1件1行で書く (差分を見やすくする)。 */
export function formatListFile(
  key: 'entries' | 'rows',
  ddragonVersion: string,
  items: readonly object[],
): string {
  const lines = items.map((item) => JSON.stringify(item)).join(',\n');
  return `{"ddragonVersion":${JSON.stringify(ddragonVersion)},"${key}":[\n${lines}\n]}\n`;
}
```

- [ ] **Step 4: 通ることを確認する**

Run: `npm run typecheck && npm run lint && npm test`

Expected: すべて成功。テストは **110件** (`build` が11件増える)。

- [ ] **Step 5: コミットする**

```bash
git add scripts/lib/build.ts tests/scripts/build.test.ts
git commit -m "feat: 候補と読みから辞書の行を作る処理を追加"
```

---

### Task 6: 実行用のスクリプト

ファイルとネットワークを扱う部分。単体テストは書かず (純粋な関数は Task 2〜5 でテスト済み)、Task 7 で実データを使って確かめる。

**Files:**
- Create: `scripts/config.ts`
- Create: `scripts/fetch-sources.ts`
- Create: `scripts/draft-readings.ts`
- Create: `scripts/build-dictionary.ts`
- Create: `data/curated.tsv`
- Modify: `package.json`、`package-lock.json`、`.gitignore`、`.prettierignore`

**Interfaces:**
- Consumes: Task 3 の `extract*`、`dedupeByName`、`mergeSnapshots`。Task 4 の `parseCurated`、`parseReadings`、`serializeReadings`、`updateReadings`、`needsReview`。Task 5 の `buildRows`、`formatReport`、`formatListFile`。
- Produces: `npm run dict:fetch`、`npm run dict:draft`、`npm run dict:build [-- --strict]`。

- [ ] **Step 1: 依存、スクリプト、無視の設定を足す**

```bash
npm install --save-dev --save-exact @sglkc/kuromoji@1.1.0
npm pkg set scripts.dict:fetch="tsx scripts/fetch-sources.ts"
npm pkg set scripts.dict:draft="tsx scripts/draft-readings.ts"
npm pkg set scripts.dict:build="tsx scripts/build-dictionary.ts"
printf 'data\n' >> .prettierignore
printf '\n# 取り込んだ元データ (再取得できる)\ndata/raw/\n' >> .gitignore
```

(`data/` は生成したファイルと TSV なので、Prettier の対象から外す。`data/raw/` は再取得できるので、Git に入れない。)

- [ ] **Step 2: 設定を書く**

`scripts/config.ts`:

```ts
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
```

`data/curated.tsv` (列の間はタブ。最初は見出しだけ):

```text
# 公式データにない名称 (モンスター、ミニオン、建造物、ルーンテラの地名) の手作業の一覧。
# 列: id, category, name, reading。読みが複数あるときは「|」で区切る。
# id は「分類:好きな英小文字の名前」にする (例: monster:baron-nashor)。
id	category	name	reading
```

- [ ] **Step 3: 取込のスクリプトを書く**

`scripts/fetch-sources.ts`:

```ts
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { DictEntry } from '../src/shared/dictionary';
import { dedupeByName, mergeSnapshots } from './lib/candidates';
import { formatListFile } from './lib/build';
import {
  extractAugments,
  extractChampionData,
  extractItems,
  extractRunes,
  extractSummonerSpells,
  type AugmentSource,
  type ChampionFullSource,
  type ItemSource,
  type RunesSource,
  type SummonerSource,
} from './lib/extract';
import { DATA_DRAGON_VERSION, PATHS, sourceUrls } from './config';

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`取得できません (${response.status}): ${url}`);
  return response.text();
}

async function readPrevious(): Promise<DictEntry[]> {
  try {
    const text = await readFile(PATHS.candidates, 'utf8');
    return (JSON.parse(text) as { entries: DictEntry[] }).entries;
  } catch {
    return [];
  }
}

const version = process.argv[2] ?? DATA_DRAGON_VERSION;
await mkdir(PATHS.raw, { recursive: true });

const raw: Record<string, string> = {};
for (const [file, url] of Object.entries(sourceUrls(version))) {
  console.log(`取得: ${url}`);
  raw[file] = await download(url);
  await writeFile(`${PATHS.raw}/${file}`, raw[file]);
}

const parse = <T>(file: string): T => JSON.parse(raw[file] ?? '') as T;
const fresh = [
  ...extractChampionData(parse<ChampionFullSource>('championFull.json'), version),
  ...extractItems(parse<ItemSource>('item.json'), version),
  ...extractRunes(parse<RunesSource>('runesReforged.json')),
  ...extractSummonerSpells(parse<SummonerSource>('summoner.json'), version),
  ...extractAugments(parse<AugmentSource>('arena.json')),
];

const merged = dedupeByName(mergeSnapshots(await readPrevious(), fresh));
await writeFile(PATHS.candidates, formatListFile('entries', version, merged));
console.log(`候補: ${merged.length} 件 (今回取り込み ${fresh.length} 件) → ${PATHS.candidates}`);
```

- [ ] **Step 4: 読みの下書きのスクリプトを書く**

`scripts/draft-readings.ts`:

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { DictEntry } from '../src/shared/dictionary';
import { dedupeByName } from './lib/candidates';
import {
  needsReview,
  parseReadings,
  serializeReadings,
  updateReadings,
  type ReadingRow,
  type Tokenize,
} from './lib/readings';
import { PATHS } from './config';

// kuromoji は CommonJS で、ESM からは default にまとめて見える。型は名前つきの書き方なので、require で読む。
const kuromoji = createRequire(import.meta.url)(
  '@sglkc/kuromoji',
) as typeof import('@sglkc/kuromoji');

function createTokenize(): Promise<Tokenize> {
  return new Promise((resolve, reject) => {
    kuromoji.builder({ dicPath: 'node_modules/@sglkc/kuromoji/dict' }).build((error, tokenizer) => {
      if (error) {
        reject(error);
        return;
      }
      resolve((text) =>
        tokenizer
          .tokenize(text)
          .map((token) => ({ surface: token.surface_form, reading: token.reading || null })),
      );
    });
  });
}

async function readExisting(): Promise<ReadingRow[]> {
  try {
    return parseReadings(await readFile(PATHS.readings, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

const candidates = dedupeByName(
  (JSON.parse(await readFile(PATHS.candidates, 'utf8')) as { entries: DictEntry[] }).entries,
);
const rows = updateReadings(await readExisting(), candidates, await createTokenize());
await writeFile(PATHS.readings, serializeReadings(rows));

const drafts = rows.filter((row) => row.status === 'draft').length;
const targets = candidates.filter((entry) => needsReview(entry.name)).length;
console.log(`確認が必要な名称: ${targets} 件 / 読みの行: ${rows.length} 行 (未確認 ${drafts} 行)`);
console.log(`${PATHS.readings} の読みを直し、確認できた行の status を ok にする。`);
```

- [ ] **Step 5: 辞書の生成のスクリプトを書く**

`scripts/build-dictionary.ts`:

```ts
import { readFile, writeFile } from 'node:fs/promises';
import type { DictEntry } from '../src/shared/dictionary';
import { buildRows, formatListFile, formatReport } from './lib/build';
import { parseCurated } from './lib/curated';
import { parseReadings } from './lib/readings';
import { PATHS } from './config';

const strict = process.argv.includes('--strict');

const source = JSON.parse(await readFile(PATHS.candidates, 'utf8')) as {
  ddragonVersion: string;
  entries: DictEntry[];
};
const result = buildRows({
  candidates: source.entries,
  readings: parseReadings(await readFile(PATHS.readings, 'utf8')),
  curated: parseCurated(await readFile(PATHS.curated, 'utf8')),
});

await writeFile(PATHS.dictionary, formatListFile('rows', source.ddragonVersion, result.rows));
console.log(formatReport(result.report));
console.log(`辞書: ${result.rows.length} 行 → ${PATHS.dictionary}`);

for (const error of result.errors) console.error(`エラー: ${error}`);
if (result.errors.length > 0) process.exit(1);
if (strict && result.unverified.length > 0) {
  console.error(`未確認の名称が ${result.unverified.length} 件あります。公開できません。`);
  process.exit(1);
}
```

- [ ] **Step 6: 型検査と lint を通す**

Run: `npm run typecheck && npm run lint && npm test`

Expected: すべて成功 (テストは 110件のまま)。

- [ ] **Step 7: コミットする**

```bash
git add package.json package-lock.json .gitignore .prettierignore scripts/config.ts scripts/fetch-sources.ts scripts/draft-readings.ts scripts/build-dictionary.ts data/curated.tsv
git commit -m "feat: 候補の取込、読みの下書き、辞書の生成のスクリプトを追加"
```

---

### Task 7: 実データで動かし、文書を直して PR を出す

**Files:**
- Create (生成): `data/candidates.json`、`data/readings.tsv`、`data/dictionary.json`
- Modify: `CLAUDE.md`、`docs/superpowers/specs/2026-12-01-lol-shiritori-design.md`、`docs/superpowers/plans/2026-12-03-roadmap.md`

- [ ] **Step 1: 元データを取り込む (ネットワークを使う)**

Run: `npm run dict:fetch`

Expected: 5つの URL の取得が並び、最後に `候補: 4107 件 (今回取り込み 11538 件) → data/candidates.json` のような行が出る。件数は、そのときの元データで多少変わる (CommunityDragon は `latest`)。**4,000〜4,200件**ならよい。外れたら止めて、元データの形が変わっていないか調べる。

- [ ] **Step 2: 読みの下書きを作る**

Run: `npm run dict:draft`

Expected: `確認が必要な名称: 2447 件 / 読みの行: 2447 行 (未確認 2447 行)` のような行が出る (設計書の見込みは約2,430語)。`data/readings.tsv` ができ、先頭は次のような行になる。

```
id	name	reading	status
augment:1	加速魔法	カソクマホウ	draft
```

- [ ] **Step 3: 辞書を生成する (まだ未確認が残る)**

Run: `npm run dict:build`

Expected: 分類ごとの集計が出て、最後に `未確認の合計: 2447`、`辞書: 1660 行 → data/dictionary.json` のような行が出る。分類ごとの全体の数は、おおよそ次のとおり。

| 分類 | 全体 |
|---|---|
| champion | 173 |
| title | 173 |
| skill | 720 |
| passive | 173 |
| skin | 2020 |
| item | 534 |
| rune | 67 |
| summoner-spell | 22 |
| augment | 225 |

> スキンは、設計書の集計 (2,021) より1件少ない。スキン名に `<nobr>` が含まれる1件が、タグを外すと別の名称と同じになり、統合されるため。こちらが正しい。

- [ ] **Step 4: 公開の検査が、いまは失敗することを確かめる**

Run: `npm run dict:build -- --strict; echo "exit: $?"`

Expected: `未確認の名称が 2447 件あります。公開できません。` が出て、`exit: 1`。(読みを確認して未確認がゼロになるまで、この検査は通らない。)

- [ ] **Step 5: 辞書が読めて、判定に使えることを確かめる**

次の内容で `scripts/probe.ts` を作り、実行して、すぐ消す (コミットしない)。

```ts
import { readFileSync } from 'node:fs';
import { judgeAnswer } from '../src/shared/answer';
import { createDictionary, type DictRow } from '../src/shared/dictionary';
import { imageUrl } from '../src/shared/image';

const { rows } = JSON.parse(readFileSync('data/dictionary.json', 'utf8')) as { rows: DictRow[] };
const verdict = judgeAnswer('じんくす', 'ジ', new Set(), createDictionary(rows));
console.log(
  verdict.kind === 'valid'
    ? verdict.entries.map((e) => [e.id, e.image && imageUrl(e.image)])
    : verdict,
);
```

Run: `npx tsx scripts/probe.ts; rm scripts/probe.ts`

Expected: `champion:Jinx` と、`https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/Jinx.png` が出る。URL をブラウザで開いて、画像が出ることも確かめる。

- [ ] **Step 6: `CLAUDE.md` を直す**

次の4か所を、Edit で置き換える。

1. 「現状」
   - 前: `共有ルール (`src/shared/`) までを実装済み。それ以外の構成とコマンドは予定。`
   - 後: `共有ルール (`src/shared/`) と、辞書を作る道具 (`scripts/`) までを実装済み。辞書の読みの確認は、これから。それ以外の構成とコマンドは予定。`
2. 構成の図
   - 前: `scripts/       辞書の取込と生成` と `data/          読みの修正、手作業の一覧` の2行
   - 後: `scripts/       辞書の取込と生成 (lib/ は純粋な関数、直下は実行用)` と `data/          候補、読みの確認、手作業の一覧、生成した辞書` の2行
3. 「単語データ」の `- 生成した辞書ファイルは手で編集せず、`data/` の修正ファイルを直して再生成する。` の行を、次の2行に置き換える。
   - `- 生成した辞書 (`data/dictionary.json`) と候補 (`data/candidates.json`) は手で編集しない。読みは `data/readings.tsv` (確認できた行の status を `ok` にする)、手作業の名称は `data/curated.tsv` を直して、`npm run dict:build` で再生成する。`
   - `- 辞書の1件は、ID (`分類:番号`)、名称、分類、画像の指定 (`ImageRef`) を持つ。同じ分類で同じ名称は最初の1件にまとめる。画像の URL は `imageUrl` で組み立て、画像はコピーして保管しない。`
4. 「コマンド」
   - `npm test             # Vitest` の行のあとに、次の3行を足す。
     ```
     npm run dict:fetch   # Data Dragon などから候補を取り込む (ネットワークを使う)
     npm run dict:draft   # 読みの下書きを data/readings.tsv に足す
     npm run dict:build   # 辞書を生成する (-- --strict は、未確認があれば失敗)
     ```
   - 「予定」の中の `npm run dict:build   # 辞書の生成` の行を消す。

- [ ] **Step 7: 設計書とロードマップを直す**

`docs/superpowers/specs/2026-12-01-lol-shiritori-design.md`:

1. 3章「整え方」の `- 「/」で並ぶ名称は分割する。` を、`- 「/」で並ぶスキルの名称は分割する (スキン名の「K/DA」のように、「/」が名称の一部のものは分割しない)。` に置き換える。
2. 6章の `- [ ] 対戦中に、回答の名称と画像を表示する。…` から始まる項目 (サブ項目5つを含む) を、次に置き換える。

```markdown
- [x] 対戦中に、回答の名称と画像を表示する。画像の情報は辞書の名称に持たせる (計画 2 で決定)。
  - 画像は名称に付ける。辞書の1件は、ID、名称、分類、画像の指定を持つ。
  - ID は `分類:元データの番号` (例: `item:3031`)。同じ分類で同じ名称は最初の1件にまとめる。ID は、読みの確認ファイルの行を引くために使う。
  - 画像の指定は、種類・ファイル名・バージョンだけを持ち、URL は `imageUrl` で組み立てる。画像がない名称は `null`。称号は、持ち主のチャンピオンの画像を使う。
  - 画像はコピーして保管しない。保管が必要になったら、Riot の規約の確認後に決める。
```

`docs/superpowers/plans/2026-12-03-roadmap.md`:

1. 計画 2 の行の末尾 `(設計書の6章) | 1 | 未作成 |` を、`(設計書の6章) | 1 | [計画あり](2026-12-04-dictionary-pipeline.md) |` に置き換える (計画 3 の行も `| 1 | 未作成 |` で終わるので、前の `(設計書の6章)` まで含めて探す)。
2. 「進め方」の最初の項目のあとに、次の行を足す。

```markdown
- 読みの確認の手順: `npm run dict:draft` で `data/readings.tsv` に下書きを足し、読みを直して status を `ok` にし、`npm run dict:build` で確かめる。公開前は `npm run dict:build -- --strict` が通ること。
```

- [ ] **Step 8: すべての検査を通し、生成物を確かめる**

Run: `npm run typecheck && npm run lint && npm test && git status --short`

Expected: 検査はすべて成功 (テスト 110件)。`git status` に、`CLAUDE.md`、設計書、ロードマップの変更と、`data/candidates.json`、`data/readings.tsv`、`data/dictionary.json`、この計画の文書が出る。`data/raw/` と `scripts/probe.ts` は出ない。

- [ ] **Step 9: コミットする**

```bash
git add data/candidates.json data/readings.tsv data/dictionary.json CLAUDE.md docs/superpowers/specs/2026-12-01-lol-shiritori-design.md docs/superpowers/plans/2026-12-03-roadmap.md docs/superpowers/plans/2026-12-04-dictionary-pipeline.md
git commit -m "feat: 実データの候補と読みの下書きを生成し、文書を実装に合わせる"
```

- [ ] **Step 10: プッシュして PR を作る**

```bash
git push -u origin feature/dictionary-pipeline
gh pr create --base develop --title "feat: 辞書の ID と画像、辞書を作る道具を追加" --body-file - <<'EOF'
## 概要

辞書の1件に ID と画像の指定を持たせ、Data Dragon と CommunityDragon から、読みの確認ファイルと辞書ファイルを作る道具を追加する。読みの確認 (約2,450語) は、この PR のあとに行う。

## 変更内容

- `src/shared/image.ts`: 画像の指定と、URL の組み立て
- `src/shared/dictionary.ts`: `DictEntry` に `id` と `image` を追加
- `scripts/`: 取込 (`dict:fetch`)、読みの下書き (`dict:draft`)、辞書の生成 (`dict:build`)
- `data/`: 候補、読みの確認ファイル (すべて draft)、手作業の一覧 (見出しだけ)、生成した辞書 (かなだけの名称のみ)
- 設計書、`CLAUDE.md`、ロードマップを実装に合わせて更新

## 確認したこと

- [x] 型検査・lint・テストが通る (テスト 110件)
- [x] ルールや構成を変えた場合は、`CLAUDE.md` と設計書も更新した
- [x] 辞書は、確認済みの読みだけを収録している (かなだけの名称は、そのまま読みにしている。読みの確認が必要な名称は、まだ入れていない)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
```

`gh pr create` は自動モードの判定で止まることがある。その場合は、`!` を付けて自分で実行する。

- [ ] **Step 11: CI の成功を確認する**

Run: `gh pr checks --watch`

Expected: `check  pass`。マージは、指示があってから行う (`gh pr merge --merge`)。
