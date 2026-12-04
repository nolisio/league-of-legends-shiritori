# 共有ルールとプロジェクト基盤 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** npm のプロジェクトと検査 (型・lint・テスト) を作り、しりとりの規則 (かなの正規化、接続判定、回答の判定) を、環境に依存しない共有コードとして実装する。

**Architecture:** 規則はすべて `src/shared/` の純粋な関数にする。ブラウザ、Cloudflare Workers、Node のどこでも動くよう、環境固有の API は使わない。辞書は `Dictionary` インターフェースで抽象化し、中身 (公式データから作る辞書) は計画 2 で作る。

**Tech Stack:** TypeScript 6.0.3 (strict)、Vitest 5.1.2、ESLint 10.16.0 + typescript-eslint 8.74.0、Prettier 3.10.2、npm。Node は 22.12 以上。

> TypeScript は 7 系ではなく **6.0.3** に固定する。typescript-eslint 8.74.0 が対応するのは TypeScript 6.1 未満のため (2026-12-03 時点)。

## Global Constraints

設計書 (`docs/superpowers/specs/2026-12-01-lol-shiritori-design.md`) の1章と3章から。すべてのタスクに適用する。

- ひらがなとカタカナは区別しない。「・」、空白、記号は無視する。
- 語尾の長音は、直前の文字を使う (ブラッドサースター → タ)。長音が続く場合はすべて取り除く。
- 長音を取り除いた後の文字が小文字なら、大文字にする (ャ → ヤ、ッ → ツ)。濁点と半濁点はそのまま扱う。
- 無効な回答は、辞書にない、頭文字が合わない、使用済み (分類が違っても、読みが同じなら使用済み)。
- 有効な回答が「ン」で終わる場合は負け。無効な回答は「ン」で終わっても負けにしない。
- 複数の名称が同じ読みを持つ場合は、該当する名称と分類をすべて返す。1語に複数の読みを登録できる。
- 正規化と接続判定は `src/shared/` の1か所にまとめ、テストを先に書く。
- 辞書はブラウザに配らない (`src/client/` から `src/shared/dictionary.ts` の `createDictionary` で作った辞書を読み込まない)。型の import は可。
- `src/shared/` は、ブラウザ・Workers・Node のどこでも動くようにする。`tsconfig.json` の `types` を空にして、環境固有の型を使えないようにする。
- 言語は TypeScript (strict)。パッケージ管理は npm。
- ブランチは git flow に従う (`feature/*` を `develop` から切り、PR で `develop` へ。merge commit)。コミットは `git-commit` スキルの手順に従う。作成者は noreply アドレス。

> コミットメッセージの末尾には、`git-commit` スキルが共同作成者の行を加える。この計画のコミット手順には、メッセージ本文だけを書く。

---

## ファイル構成

| ファイル | 役割 |
|---|---|
| `package.json`、`package-lock.json` | スクリプトと依存 |
| `tsconfig.json` | 型検査の設定 (strict、環境固有の型なし) |
| `eslint.config.js` | lint の設定 |
| `vitest.config.ts` | テストの設定 |
| `.prettierrc.json`、`.prettierignore` | 整形の設定 |
| `src/shared/kana.ts` | かなの正規化、頭文字と次の頭文字の取り出し |
| `src/shared/dictionary.ts` | 辞書の型と、行から辞書を作る関数 |
| `src/shared/answer.ts` | 回答の判定 |
| `tests/shared/*.test.ts` | 上の3つのテスト |

---

### Task 1: プロジェクト基盤

**Files:**
- Create: `package.json`、`package-lock.json` (npm が生成)、`tsconfig.json`、`eslint.config.js`、`vitest.config.ts`、`.prettierrc.json`、`.prettierignore`

**Interfaces:**
- Produces: npm スクリプト `typecheck`、`lint`、`format`、`test`。以降のタスクとCIがこれを使う。

- [ ] **Step 1: 作業ブランチを作る**

```bash
git switch develop && git pull
git switch -c feature/shared-rules
```

Expected: `Switched to a new branch 'feature/shared-rules'`

- [ ] **Step 2: `package.json` を作る**

```json
{
  "name": "league-of-legends-shiritori",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "engines": {
    "node": ">=22.12"
  },
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint . && prettier --check .",
    "format": "prettier --write .",
    "test": "vitest run"
  }
}
```

- [ ] **Step 3: 依存を、バージョンを固定してインストールする**

```bash
npm install --save-dev --save-exact typescript@6.0.3 vitest@5.1.2 eslint@10.16.0 @eslint/js@10.0.1 typescript-eslint@8.74.0 prettier@3.10.2
```

Expected: 最後に `found 0 vulnerabilities`。`package.json` に `devDependencies` が加わり、`package-lock.json` ができる。

- [ ] **Step 4: 設定ファイルを作る**

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "types": [],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src", "tests", "*.config.ts", "eslint.config.js"]
}
```

`eslint.config.js`:

```js
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['node_modules', 'dist', 'coverage', '.wrangler', 'docs'] },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
);
```

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
```

`.prettierrc.json`:

```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100
}
```

`.prettierignore`:

```
node_modules
dist
coverage
.wrangler
package-lock.json
*.md
docs
.github
.claude
.omc
```

- [ ] **Step 5: 検査が通ることを確認する**

```bash
npm run typecheck
npm run lint
npx vitest run --passWithNoTests
```

Expected: どれも終了コード 0。`lint` の最後に `All matched files use Prettier code style!`。

> `npm test` は、テストが1つもないと終了コード 1 で失敗する。これは意図したもの (テストが消えても CI が通らないようにするため)。このステップだけ `--passWithNoTests` を付ける。

- [ ] **Step 6: コミットする**

```bash
git add package.json package-lock.json tsconfig.json eslint.config.js vitest.config.ts .prettierrc.json .prettierignore
git commit -m "chore: TypeScript・Vitest・ESLint・Prettier の基盤を追加"
```

---

### Task 2: かなの正規化と接続 (`src/shared/kana.ts`)

**Files:**
- Create: `src/shared/kana.ts`
- Test: `tests/shared/kana.test.ts`

**Interfaces:**
- Produces (Task 3 と Task 4 が使う):
  - `normalizeReading(input: string): string`: 全角・半角をそろえ、空白と記号を取り除き、ひらがなをカタカナにする。
  - `headChar(reading: string): string | null`: 先頭の文字。空のときと先頭が長音のときは `null`。
  - `tailChar(reading: string): string | null`: 次の頭文字。語尾の長音を取り除き、小文字を大文字にする。空のときと長音だけのときは `null`。
  - `endsWithN(reading: string): boolean`: `tailChar(reading) === 'ン'`。

- [ ] **Step 1: 失敗するテストを書く**

`tests/shared/kana.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { endsWithN, headChar, normalizeReading, tailChar } from '../../src/shared/kana';

describe('normalizeReading', () => {
  it('ひらがなをカタカナにする', () => {
    expect(normalizeReading('ひらがな')).toBe('ヒラガナ');
  });

  it('半角カナを全角にそろえ、濁点を合成する', () => {
    expect(normalizeReading('ｶﾞﾚﾝ')).toBe('ガレン');
  });

  it('「・」、空白、記号を取り除く', () => {
    expect(normalizeReading('ミス・フォーチュン')).toBe('ミスフォーチュン');
    expect(normalizeReading(' ガ レ ン！ ')).toBe('ガレン');
    expect(normalizeReading('「ジンクス」')).toBe('ジンクス');
  });

  it('長音は取り除かない', () => {
    expect(normalizeReading('サーペント')).toBe('サーペント');
  });

  it('ヴを保つ (ひらがなの「ゔ」もヴにする)', () => {
    expect(normalizeReading('ヴェイン')).toBe('ヴェイン');
    expect(normalizeReading('ゔぇいん')).toBe('ヴェイン');
  });

  it('かな以外の文字はそのまま残す (全角英字は半角にそろう)', () => {
    expect(normalizeReading('漢字Ａ')).toBe('漢字A');
  });

  it('空の入力は空にする', () => {
    expect(normalizeReading('')).toBe('');
    expect(normalizeReading('！？')).toBe('');
  });
});

describe('headChar', () => {
  it('先頭の文字を返す', () => {
    expect(headChar('ガレン')).toBe('ガ');
    expect(headChar('ヴェイン')).toBe('ヴ');
  });

  it('空のとき、先頭が長音のときは null', () => {
    expect(headChar('')).toBeNull();
    expect(headChar('ーア')).toBeNull();
  });
});

describe('tailChar', () => {
  it('最後の文字を返す', () => {
    expect(tailChar('ガレン')).toBe('ン');
    expect(tailChar('ダリウス')).toBe('ス');
  });

  it('語尾の長音は直前の文字を使う', () => {
    expect(tailChar('ブラッドサースター')).toBe('タ');
    expect(tailChar('ティーモ')).toBe('モ');
  });

  it('長音が続くときは、すべて取り除く', () => {
    expect(tailChar('ラーー')).toBe('ラ');
  });

  it('小文字は大文字に直す', () => {
    expect(tailChar('ガッ')).toBe('ツ');
    expect(tailChar('ヴァ')).toBe('ア');
    expect(tailChar('ジョ')).toBe('ヨ');
  });

  it('長音を取り除いたあとの小文字も大文字に直す', () => {
    expect(tailChar('ジャー')).toBe('ヤ');
  });

  it('濁点と半濁点はそのまま', () => {
    expect(tailChar('ガレギ')).toBe('ギ');
    expect(tailChar('ロッポ')).toBe('ポ');
    expect(tailChar('ヴ')).toBe('ヴ');
  });

  it('空のとき、長音だけのときは null', () => {
    expect(tailChar('')).toBeNull();
    expect(tailChar('ー')).toBeNull();
  });
});

describe('endsWithN', () => {
  it('「ン」で終わるとき true', () => {
    expect(endsWithN('ガレン')).toBe(true);
  });

  it('語尾の長音を取り除いたあとが「ン」でも true', () => {
    expect(endsWithN('ガレンー')).toBe(true);
  });

  it('「ン」で終わらないとき false', () => {
    expect(endsWithN('ガレ')).toBe(false);
    expect(endsWithN('ジャー')).toBe(false);
    expect(endsWithN('')).toBe(false);
  });
});
```

- [ ] **Step 2: テストが失敗することを確認する**

```bash
npx vitest run tests/shared/kana.test.ts
```

Expected: FAIL。`Cannot find module '../../src/shared/kana'` と `Test Files  1 failed (1)`。

- [ ] **Step 3: 実装する**

`src/shared/kana.ts`:

```ts
/** 小文字のかなを、しりとりで使う大文字に直す表 (カタカナ)。 */
const SMALL_TO_LARGE: Readonly<Record<string, string>> = {
  ァ: 'ア',
  ィ: 'イ',
  ゥ: 'ウ',
  ェ: 'エ',
  ォ: 'オ',
  ッ: 'ツ',
  ャ: 'ヤ',
  ュ: 'ユ',
  ョ: 'ヨ',
  ヮ: 'ワ',
  ヵ: 'カ',
  ヶ: 'ケ',
};

const LONG_MARK = 'ー';

function hiraganaToKatakana(text: string): string {
  return text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
}

/**
 * 回答や辞書の読みを、比較できる形に整える。
 * 全角・半角をそろえ、空白と記号を取り除き、ひらがなをカタカナにする。
 * かな以外の文字 (漢字、英字) はそのまま残る。辞書の読みはかなだけなので、一致しない。
 */
export function normalizeReading(input: string): string {
  const unified = input.normalize('NFKC').replace(/[\s\p{P}\p{S}]/gu, '');
  return hiraganaToKatakana(unified);
}

/** 読みの先頭の文字。先頭が長音のときと、空のときは null。 */
export function headChar(reading: string): string | null {
  const first = [...reading][0];
  if (first === undefined || first === LONG_MARK) return null;
  return first;
}

/**
 * 次の人が使う頭文字。
 * 語尾の長音はすべて取り除いて直前の文字を使い、小文字は大文字に直す。
 * 濁点と半濁点はそのまま。空のときと、長音だけのときは null。
 */
export function tailChar(reading: string): string | null {
  const chars = [...reading];
  while (chars.at(-1) === LONG_MARK) chars.pop();
  const last = chars.at(-1);
  if (last === undefined) return null;
  return SMALL_TO_LARGE[last] ?? last;
}

/** 「ン」で終わる読みか。長音と小文字の規則を適用したあとの文字で判定する。 */
export function endsWithN(reading: string): boolean {
  return tailChar(reading) === 'ン';
}
```

- [ ] **Step 4: テストが通ることを確認する**

```bash
npx vitest run tests/shared/kana.test.ts
```

Expected: PASS。`Test Files  1 passed (1)`、`Tests  19 passed (19)`。

- [ ] **Step 5: 型検査と lint を通す**

```bash
npm run typecheck && npm run lint
```

Expected: どちらも終了コード 0。

- [ ] **Step 6: コミットする**

```bash
git add src/shared/kana.ts tests/shared/kana.test.ts
git commit -m "feat: かなの正規化と接続の規則を追加"
```

---

### Task 3: 辞書の型と作成 (`src/shared/dictionary.ts`)

**Files:**
- Create: `src/shared/dictionary.ts`
- Test: `tests/shared/dictionary.test.ts`

**Interfaces:**
- Consumes: Task 2 の `normalizeReading(input: string): string`。
- Produces (Task 4 と、計画 2 以降が使う):
  - `CATEGORIES`: 分類の一覧 (`as const`)。`type Category = (typeof CATEGORIES)[number]`
  - `interface DictEntry { readonly name: string; readonly category: Category }`
  - `interface DictRow extends DictEntry { readonly reading: string }`
  - `interface Dictionary { lookup(normalizedReading: string): readonly DictEntry[] }`
  - `createDictionary(rows: readonly DictRow[]): Dictionary`: 読みが空の行は `Error('読みが空です: <name>')` を投げる。

- [ ] **Step 1: 失敗するテストを書く**

`tests/shared/dictionary.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createDictionary } from '../../src/shared/dictionary';

describe('createDictionary', () => {
  it('読みから名称と分類を引ける', () => {
    const dict = createDictionary([{ reading: 'ガレン', name: 'ガレン', category: 'champion' }]);
    expect(dict.lookup('ガレン')).toEqual([{ name: 'ガレン', category: 'champion' }]);
  });

  it('登録する読みを整える (ひらがなで書いても引ける)', () => {
    const dict = createDictionary([{ reading: 'がれん', name: 'ガレン', category: 'champion' }]);
    expect(dict.lookup('ガレン')).toHaveLength(1);
  });

  it('1つの名称に複数の読みを登録できる', () => {
    const dict = createDictionary([
      { reading: 'ビーエフソード', name: 'B. F. ソード', category: 'item' },
      { reading: 'ビッグフォースソード', name: 'B. F. ソード', category: 'item' },
    ]);
    expect(dict.lookup('ビーエフソード')).toHaveLength(1);
    expect(dict.lookup('ビッグフォースソード')).toHaveLength(1);
  });

  it('同じ読みの別の名称や分類は、すべて返す', () => {
    const dict = createDictionary([
      { reading: 'ジンクス', name: 'ジンクス', category: 'champion' },
      { reading: 'ジンクス', name: 'ジンクス', category: 'skin' },
    ]);
    expect(dict.lookup('ジンクス')).toEqual([
      { name: 'ジンクス', category: 'champion' },
      { name: 'ジンクス', category: 'skin' },
    ]);
  });

  it('同じ読み・名称・分類は1件にまとめる', () => {
    const dict = createDictionary([
      { reading: 'ジンクス', name: 'ジンクス', category: 'champion' },
      { reading: 'じんくす', name: 'ジンクス', category: 'champion' },
    ]);
    expect(dict.lookup('ジンクス')).toHaveLength(1);
  });

  it('ない読みは空を返す', () => {
    const dict = createDictionary([]);
    expect(dict.lookup('ガレン')).toEqual([]);
  });

  it('読みが空の行はエラーにする', () => {
    expect(() => createDictionary([{ reading: '・', name: '不明', category: 'item' }])).toThrow(
      '読みが空です: 不明',
    );
  });
});
```

- [ ] **Step 2: テストが失敗することを確認する**

```bash
npx vitest run tests/shared/dictionary.test.ts
```

Expected: FAIL。`Cannot find module '../../src/shared/dictionary'`。

- [ ] **Step 3: 実装する**

`src/shared/dictionary.ts`:

```ts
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

/** 辞書の1件。正式名称と分類。 */
export interface DictEntry {
  readonly name: string;
  readonly category: Category;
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
      entries.push({ name: row.name, category: row.category });
    }
    byReading.set(key, entries);
  }

  return {
    lookup: (normalizedReading) => byReading.get(normalizedReading) ?? [],
  };
}
```

- [ ] **Step 4: テストが通ることを確認する**

```bash
npx vitest run tests/shared/dictionary.test.ts
```

Expected: PASS。`Tests  7 passed (7)`。

- [ ] **Step 5: 型検査と lint を通す**

```bash
npm run typecheck && npm run lint
```

Expected: どちらも終了コード 0。

- [ ] **Step 6: コミットする**

```bash
git add src/shared/dictionary.ts tests/shared/dictionary.test.ts
git commit -m "feat: 辞書の型と作成関数を追加"
```

---

### Task 4: 回答の判定 (`src/shared/answer.ts`)

**Files:**
- Create: `src/shared/answer.ts`
- Test: `tests/shared/answer.test.ts`

**Interfaces:**
- Consumes: Task 2 の `endsWithN`、`headChar`、`normalizeReading`、`tailChar`。Task 3 の `DictEntry`、`Dictionary`。
- Produces (計画 3 の GameRoom が使う):
  - `type InvalidReason = 'empty' | 'wrong_head' | 'not_in_dictionary' | 'already_used'`
  - `type Verdict = { kind: 'invalid'; reason: InvalidReason } | { kind: 'valid'; reading: string; entries: readonly DictEntry[]; nextHead: string; endsWithN: boolean }`
  - `judgeAnswer(input: string, requiredHead: string, usedReadings: ReadonlySet<string>, dictionary: Dictionary): Verdict`
- 判定の順序: 空 → 頭文字が違う → 辞書にない → 使用済み。

- [ ] **Step 1: 失敗するテストを書く**

`tests/shared/answer.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { judgeAnswer } from '../../src/shared/answer';
import { createDictionary } from '../../src/shared/dictionary';

const dictionary = createDictionary([
  { reading: 'ガレン', name: 'ガレン', category: 'champion' },
  { reading: 'ジンクス', name: 'ジンクス', category: 'champion' },
  { reading: 'ジンクス', name: 'ジンクス', category: 'skin' },
  { reading: 'ブラッドサースター', name: 'ブラッドサースター', category: 'item' },
  { reading: 'ジャー', name: 'ジャー', category: 'item' },
]);

const none: ReadonlySet<string> = new Set();

describe('judgeAnswer', () => {
  it('有効な回答は、読みと該当する名称と次の頭文字を返す', () => {
    expect(judgeAnswer('ジンクス', 'ジ', none, dictionary)).toEqual({
      kind: 'valid',
      reading: 'ジンクス',
      entries: [
        { name: 'ジンクス', category: 'champion' },
        { name: 'ジンクス', category: 'skin' },
      ],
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
});
```

- [ ] **Step 2: テストが失敗することを確認する**

```bash
npx vitest run tests/shared/answer.test.ts
```

Expected: FAIL。`Cannot find module '../../src/shared/answer'`。

- [ ] **Step 3: 実装する**

`src/shared/answer.ts`:

```ts
import type { DictEntry, Dictionary } from './dictionary';
import { endsWithN, headChar, normalizeReading, tailChar } from './kana';

export type InvalidReason = 'empty' | 'wrong_head' | 'not_in_dictionary' | 'already_used';

export type Verdict =
  | { readonly kind: 'invalid'; readonly reason: InvalidReason }
  | {
      readonly kind: 'valid';
      /** 整えた読み。使用済みの記録に使う。 */
      readonly reading: string;
      /** 該当する名称と分類 (複数ありうる)。 */
      readonly entries: readonly DictEntry[];
      /** 次の人が使う頭文字。 */
      readonly nextHead: string;
      /** 「ン」で終わるか。true なら、回答した人の負け。 */
      readonly endsWithN: boolean;
    };

function invalid(reason: InvalidReason): Verdict {
  return { kind: 'invalid', reason };
}

/**
 * 回答を判定する。無効な回答は、次の順で最初に当たる理由を返す。
 * 空 → 頭文字が違う → 辞書にない → 使用済み。
 * 「ン」で終わる回答は有効で、負けにするかどうかは呼び出し側が endsWithN で決める。
 *
 * @param input 入力された文字列 (整えていないもの)
 * @param requiredHead 求められる頭文字。tailChar の結果か、最初に出した文字 (整え済み)
 * @param usedReadings 使用済みの読み (整え済み)
 */
export function judgeAnswer(
  input: string,
  requiredHead: string,
  usedReadings: ReadonlySet<string>,
  dictionary: Dictionary,
): Verdict {
  const reading = normalizeReading(input);
  const head = headChar(reading);
  const nextHead = tailChar(reading);
  if (head === null || nextHead === null) return invalid('empty');
  if (head !== requiredHead) return invalid('wrong_head');

  const entries = dictionary.lookup(reading);
  if (entries.length === 0) return invalid('not_in_dictionary');
  if (usedReadings.has(reading)) return invalid('already_used');

  return { kind: 'valid', reading, entries, nextHead, endsWithN: endsWithN(reading) };
}
```

- [ ] **Step 4: テストが通ることを確認する**

```bash
npx vitest run tests/shared/answer.test.ts
```

Expected: PASS。`Tests  11 passed (11)`。

- [ ] **Step 5: 型検査と lint を通す**

```bash
npm run typecheck && npm run lint
```

Expected: どちらも終了コード 0。

- [ ] **Step 6: コミットする**

```bash
git add src/shared/answer.ts tests/shared/answer.test.ts
git commit -m "feat: 回答の判定を追加"
```

---

### Task 5: CI と文書を実態に合わせ、PR を出す

**Files:**
- Modify: `CLAUDE.md` (「現状」と「コマンド」の節)
- Modify: `docs/git-flow.md` (「ブランチ保護と CI」の節)

**Interfaces:**
- Consumes: Task 1 の npm スクリプト。`.github/workflows/ci.yml` は `package.json` があると `npm ci`、`typecheck`、`lint`、`npm test` を実行する (変更不要)。

- [ ] **Step 1: すべての検査を通す**

```bash
npm run typecheck && npm run lint && npm test
```

Expected: 終了コード 0。`Test Files  3 passed (3)`、`Tests  37 passed (37)`。

- [ ] **Step 2: `CLAUDE.md` の「現状」を直す**

`old_string`:

```
実装前。下の構成とコマンドは予定。
```

`new_string`:

```
共有ルール (`src/shared/`) までを実装済み。それ以外の構成とコマンドは予定。
ロードマップ: `docs/superpowers/plans/2026-12-03-roadmap.md`
```

- [ ] **Step 3: `CLAUDE.md` の「コマンド」を直す**

`old_string`:

````
## コマンド (予定)

実装時に確定させ、ここを更新する。

```bash
npm run dev          # ローカル起動
npm run typecheck
npm run lint
npm test             # Vitest (Workers のテストを含む)
npm run test:e2e     # Playwright
npm run dict:build   # 辞書の生成
```
````

`new_string`:

````
## コマンド

```bash
npm run typecheck    # 型検査
npm run lint         # ESLint と Prettier の検査
npm run format       # Prettier で整形
npm test             # Vitest
```

予定 (実装時に確定させ、ここを更新する):

```bash
npm run dev          # ローカル起動
npm run test:e2e     # Playwright
npm run dict:build   # 辞書の生成
```
````

- [ ] **Step 4: `docs/git-flow.md` の「ブランチ保護と CI」を直す**

`old_string`:

```
- CI (`check`) は PR と、`main` と `develop` へのプッシュで動く。`package.json` がない間は検査を省略する。
- コードができたら、`check` を両ブランチの必須チェックに追加する。
```

`new_string`:

```
- CI (`check`) は PR と、`main` と `develop` へのプッシュで動き、型検査、lint、テストを実行する。
- `check` は両ブランチの必須チェック。
```

- [ ] **Step 5: コミットする**

```bash
git add CLAUDE.md docs/git-flow.md docs/superpowers/plans/2026-12-03-roadmap.md docs/superpowers/plans/2026-12-03-shared-rules-foundation.md
git commit -m "docs: 共有ルールの実装に合わせて文書を更新し、計画を追加"
```

- [ ] **Step 6: プッシュして PR を作る**

```bash
git push -u origin feature/shared-rules
gh pr create --base develop --title "feat: 共有ルールとプロジェクト基盤を追加" --body-file - <<'EOF'
## 概要

npm のプロジェクトと検査 (型・lint・テスト) を作り、しりとりの規則 (かなの正規化、接続判定、回答の判定) を共有コードとして実装する。

## 変更内容

- `src/shared/kana.ts`: かなの正規化、頭文字と次の頭文字の取り出し
- `src/shared/dictionary.ts`: 辞書の型と、行から辞書を作る関数
- `src/shared/answer.ts`: 回答の判定
- npm の基盤 (TypeScript、Vitest、ESLint、Prettier) と、テスト 37件
- `CLAUDE.md` と `docs/git-flow.md` を実態に合わせて更新、ロードマップと計画 1 を追加

## 確認したこと

- [x] 型検査・lint・テストが通る (テスト 37件)
- [x] ルールや構成を変えた場合は、`CLAUDE.md` と設計書も更新した
- [x] 辞書は、確認済みの読みだけを収録している (辞書の収録なし)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
```

`gh pr create` は自動モードの判定で止まることがある。その場合は、`!` を付けて自分で実行する。

- [ ] **Step 7: CI の成功を確認する**

```bash
gh pr checks --watch
```

Expected: `check` が `pass`。ログに `npm ci`、型検査、lint、テストの各ステップが実行されたこと (省略の通知が出ていないこと) を確認する。

- [ ] **Step 8: `check` を必須チェックにする (PR のマージ前)**

`gh api` は自動モードの判定で止まることがある。その場合は、`!` を付けて自分で実行する。

```bash
for BRANCH in develop main; do
gh api -X PUT "repos/nolisio/league-of-legends-shiritori/branches/$BRANCH/protection" --silent --input - <<'EOF'
{
  "required_status_checks": { "strict": false, "contexts": ["check"] },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 0,
    "dismiss_stale_reviews": false,
    "require_code_owner_reviews": false
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
EOF
done
```

確認:

```bash
for BRANCH in develop main; do gh api "repos/nolisio/league-of-legends-shiritori/branches/$BRANCH/protection/required_status_checks" --jq .contexts; done
```

Expected: `["check"]` が2行 (develop と main)。

- [ ] **Step 9: PR をマージし、ローカルを整える**

```bash
gh pr merge --merge
git switch develop && git pull
git branch -d feature/shared-rules
```

Expected: `develop` に merge commit が入り、リモートの `feature/shared-rules` は自動で削除される。
