# CLAUDE.md

League of Legends の名称で遊ぶ、一般公開の1対1オンラインしりとり。

詳しい仕様: `docs/superpowers/specs/2026-12-01-lol-shiritori-design.md`
仕様を変えるときは、設計書とこのファイルを一緒に更新する。

## 現状

共有ルール (`src/shared/`) と、辞書を作る道具 (`scripts/`) までを実装済み。辞書の読みの確認は、これから。それ以外の構成とコマンドは予定。
ロードマップ: `docs/superpowers/plans/2026-12-03-roadmap.md`

## MVP の範囲

- 含む: ランダムマッチ、招待URL対戦、ニックネームのみ (ログインなし)
- 含まない: アカウント、ランキング、チャット、CPU 対戦、3人以上の対戦、データベース

## ゲームルールの要点

- 一発勝負。1ターン20秒 (締切に0.5秒の猶予)
- 負け: 時間切れ、有効な回答が「ン」で終わる、降参、切断から30秒以内に戻らない
- 無効 (言い直し可): 辞書にない、頭文字が違う、使用済みの読み、長すぎる (100文字超)
- 接続: ひら/カナと記号は無視。語尾の長音は直前の文字、小文字は大文字。濁点・半濁点はそのまま
- 入力候補は表示しない

## 技術構成

Cloudflare Workers + Durable Objects、React + Vite、TypeScript (strict)、npm

| 部品 | 役割 |
|---|---|
| Worker | 画面の配信、振り分け、接続の検査 |
| `Matchmaker` (DO・1個) | ランダムマッチ |
| `GameRoom` (DO・1試合1個) | 審判、タイマー、状態保存、辞書検索 |

```
src/client/    画面
src/worker/    Worker と Durable Objects
src/shared/    ルールと通信の型
scripts/       辞書の取込と生成 (lib/ は純粋な関数、直下は実行用)
data/          候補、読みの確認、手作業の一覧、生成した辞書
tests/
```

## 守ること

### 対戦

- 判定と時間はサーバーが決める。画面は入力と表示だけ。
- 辞書はブラウザに配らない (`src/client/` から読み込まない)。
- 正規化と接続判定は `src/shared/` の1か所に置き、テストを先に書く。

### Durable Objects

- WebSocket は Hibernation API。`setTimeout` / `setInterval` は使わない。
- alarm は1つ。締切を保存して一番近いものを設定し、何度実行されても同じ結果にする。
- 時間切れは alarm の発火時刻ではなく、保存した締切で判定する。
- 状態は SQLite に保存してからメモリに反映する。
- デプロイで接続が切れる前提で、再接続して再開できるようにする。
- Cloudflare の仕様と制限は、記憶に頼らず公式ドキュメントで確認する。

### 単語データ

- 名前の付いたものは広く収録する (購入不可アイテム、スキン、称号なども含む)。
- 漢字・英数字を含む名称は、人が読みを確認した語だけを収録する。自動下書きを確認済みにしない。
- 生成した辞書 (`data/dictionary.json`) と候補 (`data/candidates.json`) は手で編集しない。読みは `data/readings.tsv` (確認できた行の status を `ok` にする)、手作業の名称は `data/curated.tsv` を直して、`npm run dict:build` で再生成する。
- 辞書の1件は、ID (`分類:番号`)、名称、分類、画像の指定 (`ImageRef`) を持つ。同じ分類で同じ名称は最初の1件にまとめる。画像の URL は `imageUrl` で組み立て、画像はコピーして保管しない。
- スキン名末尾の括弧は外して統合し、ゲームから消えた名称は残す。
- 公開は、対象の全分類で未確認の語がゼロになってから。

### 公開と費用

- Riot Games の非公式ファンサイトであることを全ページに明記する。
- Riot Games の規約を確認するまでは非営利 (広告・課金なし)。
- Cloudflare の無料枠で始める。有料プランへの変更とデプロイは、指示があるときだけ行う。

## コマンド

```bash
npm run typecheck    # 型検査
npm run lint         # ESLint と Prettier の検査
npm run format       # Prettier で整形
npm test             # Vitest
npm run dict:fetch   # Data Dragon などから候補を取り込む (ネットワークを使う)
npm run dict:draft   # 読みの下書きを data/readings.tsv に足す
npm run dict:build   # 辞書を生成する (-- --strict は、未確認があれば失敗)
```

予定 (実装時に確定させ、ここを更新する):

```bash
npm run dev          # ローカル起動
npm run test:e2e     # Playwright
```

## Git

@docs/git-flow.md

## 言語

会話、文書、コメント、画面の文言は日本語。コードの識別子は英語。

## 未解決の事項

設計書の「6. 未解決の事項」を参照。該当する作業の前に確認する。
