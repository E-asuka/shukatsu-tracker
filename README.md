# 就活トラッカー

ブラウザ完結の就活応募企業管理アプリです。  
ログイン・サーバー不要で、データは端末の `localStorage` に保存されます。

**個人の選考メモや志望動機などの実データはリポジトリに含まれません。**

## 使用スキル

| 分類 | 内容 |
| --- | --- |
| 言語 | TypeScript, HTML, CSS |
| ライブラリ / フレームワーク | React, React Router, Zustand, Vite |
| その他 | date-fns, @holiday-jp/holiday_jp, localStorage, Notification API, CSV入出力 |

ポートフォリオ掲載用（短文）:

> React / TypeScript / Vite / Zustand / React Router

## 機能

- 企業名・職種・選考ステータス・応募経路の管理
- 締切・面接日のカレンダー（土日・日本の祝日の色分け）
- 今日／今週の予定ダッシュボード
- ブラウザ通知リマインド（当日・翌日）
- 面接対策（自己PR / 志望動機 / 前職で力を入れたこと / その他 + 企業別メモ）
- 一覧の検索・フィルタ
- CSV エクスポート／インポート

## 技術スタック（詳細）

- React 19 + TypeScript
- Vite
- React Router
- Zustand（persist / localStorage）
- date-fns
- @holiday-jp/holiday_jp

## 起動

```bash
npm install
npm run dev
```

ブラウザで表示された URL（通常は http://localhost:5173）を開いてください。

```bash
npm run build
```

本番用ビルドは `dist/` に出力されます。
