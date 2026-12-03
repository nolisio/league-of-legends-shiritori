# Git 運用ルール (git flow)

このリポジトリのブランチ運用は、記事 [【Git-flowとは？】初心者でもわかる、シンプルで効果的なブランチ管理](https://zenn.dev/yukun369/articles/3b286fcb308e33) の git flow に従う。原典は Vincent Driessen 氏の [A successful Git branching model](https://nvie.com/posts/a-successful-git-branching-model/)。

記事にない取り決め (マージ方式、PR、タグの名前など) には ※ を付けている。

## 運用方式

- ブランチ構成は git flow に従う。
- 統合はすべて GitHub の **PR 経由**で行う ※。`git flow` コマンドは使わない (手元で `main` に直接マージするため、ブランチ保護と合わない)。
- 以下の手順は、通常の `git` と `gh` で行う。

## ブランチ

| ブランチ | 作成元 | 統合先 | 役割 |
|---|---|---|---|
| `main` | — | — | リリース済みのコード。常にリリースできる状態。直接コミットしない。 |
| `develop` | `main` | — | 日常の開発。GitHub のデフォルトブランチ ※。直接コミットしない ※。 |
| `feature/<name>` | `develop` | `develop` | 新機能と通常の修正 |
| `release/<version>` | `develop` | `main` と `develop` | リリース前の最終調整 (バグ修正、文書の更新) |
| `hotfix/<version>` | `main` | `main` と `develop` | リリース後の緊急修正 |

### 命名 ※

- `feature/<name>`: 英小文字とハイフン (例: `feature/dictionary-build`)
- `release/<version>`、`hotfix/<version>`: バージョン番号 (例: `release/0.1.0`)
- バージョンは `MAJOR.MINOR.PATCH`。タグは `v` を付けて `v0.1.0` とする。

## マージ方式 ※

すべての PR で **merge commit** を使う。squash と rebase は使わない。

## 手順

### 機能の追加 (feature)

```bash
git switch develop && git pull
git switch -c feature/<name>
# 作業してコミット
git push -u origin feature/<name>
gh pr create --base develop
# PR を merge commit でマージし、ブランチを削除する
```

### リリース (release)

```bash
git switch develop && git pull
git switch -c release/<version>
# 最終調整だけを行う (新機能は入れない)
git push -u origin release/<version>
gh pr create --base main            # 1. main へ
# マージ後、main にタグを付ける
git switch main && git pull
git tag -a v<version> -m "v<version>"
git push origin v<version>
gh pr create --base develop --head release/<version>   # 2. develop へ戻す
```

`main` と `develop` の両方にマージしてから、リリースブランチを削除する。

### 緊急修正 (hotfix)

```bash
git switch main && git pull
git switch -c hotfix/<version>
# 修正してコミット
git push -u origin hotfix/<version>
gh pr create --base main            # 1. main へ
# マージ後、main にタグを付ける (リリースと同じ)
gh pr create --base develop --head hotfix/<version>    # 2. develop へ
```

### コンフリクト

1. 対象ファイルの `<<<<<<<` `=======` `>>>>>>>` を手で直す。
2. `git add <file>`
3. `git commit` でマージを完了する。

### ブランチの削除

```bash
git branch -d <branch>                # ローカル
git push origin --delete <branch>     # リモート (PR のマージ時に自動で消す設定でもよい)
```

## コミットと PR ※

- コミットメッセージと PR のタイトルは、`feat:` `fix:` `docs:` `refactor:` `test:` `chore:` などの接頭辞と日本語の要約。
- PR は `.github/pull_request_template.md` を使う。
- 作成者は GitHub の noreply アドレス (このリポジトリのローカル設定)。公開リポジトリなので、グローバル設定のメールアドレスは使わない。

## Claude の作業範囲 ※

- コミット、プッシュ、PR の作成は、指示があるときだけ行う。
- PR のマージ、タグの作成、リリースは、指示があるときだけ行う。
- `main` と `develop` には直接コミットしない。

## ブランチ保護と CI ※

- `main` と `develop` は保護する。PR 必須、承認数0、強制プッシュと削除は禁止。
- CI (`check`) は PR と、`main` と `develop` へのプッシュで動く。`package.json` がない間は検査を省略する。
- コードができたら、`check` を両ブランチの必須チェックに追加する。

## リポジトリ設定 ※

- デフォルトブランチは `develop`。
- マージ方式は merge commit だけを許可する (squash と rebase は無効)。
- PR のマージ後は、ブランチを自動で削除する。
