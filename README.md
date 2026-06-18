<p align="center">
  <img src="public/clipsaw.png" alt="Clipsaw" width="128" />
</p>

<h1 align="center">Clipsaw</h1>

<p align="center">ローカルの動画・音声ファイルを分割・結合するネイティブデスクトップアプリ。Tauri 製で、メディア処理はすべてマシン内で完結する。</p>

長時間の録音・録画ファイルを任意の区間で分割・書き出す。複数ファイルにまたがる録音・録画にも対応し、事前結合してから作業できる。

## ユースケース

- バンド練習の 2 時間通し録音 (wav) → 曲ごとに mp3 で分割保存
- Podcast 用の長時間動画 (mp4) → 複数パートに分割
- ゲームプレイ録画 (mp4/mov) → 試合ごとに分割
- 録画ソフトが自動分割した複数ファイル → 結合してから分割

## 技術スタック

| レイヤー | 技術 |
|---|---|
| アプリフレームワーク | Tauri 2.x (ネイティブデスクトップ) |
| バックエンド | Rust (コマンド処理・DB・FFmpeg 制御) |
| フロントエンド | Next.js 16 (App Router, static export) + TypeScript |
| UI | shadcn/ui + Tailwind CSS 4 (ダークテーマ) |
| 波形描画 | Canvas API |
| メディア処理 | FFmpeg (sidecar バイナリ) |
| DB | SQLite (rusqlite, bundled) |

## 前提

- [Rust](https://www.rust-lang.org/) (stable)
- Node.js + [pnpm](https://pnpm.io/)
- [Tauri CLI](https://tauri.app/) — `cargo install tauri-cli` または `cargo tauri` が使えること

### FFmpeg / FFprobe sidecar の配置

メディア処理は同梱の sidecar バイナリを使う。ビルド前に、プラットフォームの target triple 付きで静的バイナリを `src-tauri/bin/` に配置する必要がある。

```
src-tauri/bin/ffmpeg-<target-triple>
src-tauri/bin/ffprobe-<target-triple>
```

例 (Apple Silicon macOS):

```
src-tauri/bin/ffmpeg-aarch64-apple-darwin
src-tauri/bin/ffprobe-aarch64-apple-darwin
```

target triple は `rustc -Vv | grep host` で確認できる。

## セットアップ

```bash
git clone <repo-url> && cd clipsaw
pnpm install
```

## 使い方

### 開発モード (ネイティブアプリ + ホットリロード)

```bash
make tauri-dev
# または: cargo tauri dev
```

### プロダクションビルド

```bash
make tauri-build
# または: cargo tauri build
```

ビルド成果物 (`.app` / `.dmg` 等) は `src-tauri/target/release/bundle/` に出力される。

### その他のコマンド

```bash
npm test          # Vitest 一回実行
npm run test:watch  # Vitest ウォッチモード
make release      # git tag + push + GitHub Release 作成
```

## ワークフロー

1. **入出力ディレクトリ設定** — アプリ内で入力 / 出力ディレクトリを指定
2. **プロジェクト作成** — ファイルを選択し、プロジェクト名を付ける
3. **結合** (複数ファイル時) — 同一形式のファイルを自動結合
4. **プレビュー** — 動画再生 / 波形表示でメディアを確認
5. **タイムライン編集** — 分割ポイントを設定 (現在の再生位置から Set From / Set To)
6. **分割実行** — copy モード (無劣化) または mp3 変換で書き出し

分割・結合はバックグラウンドで実行され、進捗はリアルタイムに表示される。

## データの保存先

DB・波形キャッシュ・結合済ファイルは OS のアプリデータディレクトリ (`appDataDir`) 配下に保存される。

| 内容 | 場所 |
|---|---|
| SQLite DB | `appDataDir/clipsaw.db` |
| 波形キャッシュ | `appDataDir/waveform-cache/` |
| 入力 / 出力ディレクトリ | アプリ内設定で指定 |

## ライセンス

[MIT](LICENSE)
