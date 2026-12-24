# COACH STYLE 公式サイト

Astro 6.3 で生成する静的サイトです。Node.js 24 を推奨します。

- `npm ci` で依存関係をインストール
- `npm run dev` で開発サーバーを起動
- `npm run build` で dist を生成し、ファイル参照を検証
- `npm run preview` でビルド結果を確認

本文、リンク、操作は `src/pages/index.astro`、デザインは `src/style.css`、画像と動画は `public/assets` で管理します。画像を差し替える際はキャッシュ対策としてファイル名を変更します。Vercel の公開ディレクトリは `dist` です。
