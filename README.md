# 世界を旅しよう ／ 世界の国々 旅行ガイド

「[世界史を知ろう（近現代）](https://acojapon-cmyk.github.io/world.history/modern.html)」に載っている国々を中心に、オセアニアやカリブ海の国なども加えた 132 の国と地域について、
観光スポット・通貨・宗教・ビザ・マナーなど、旅行に必要な情報をまとめるサイトです（日本語）。

- 公開ページ（GitHub Pages 設定後）: https://acojapon-cmyk.github.io/world.tourguide/

## しくみ

| 場所 | 中身 |
|---|---|
| `data/countries.json` | 地域と国の一覧（並び順・国旗・ファイル名） |
| `content/countries/〇〇.md` | 1か国ずつのページの中身。ファイルがある国だけ公開され、無い国はトップに「準備中」と出る |
| `scripts/build.mjs` | Markdown から HTML を作るスクリプト（追加のインストール不要） |
| `site/assets/` | 見た目（CSS）と国名検索（JS） |

`main` ブランチが更新されると、GitHub Actions が自動でサイトを作り直して公開します。

## 国ページの書き方

```
---
name: タイ                 ← data/countries.json と同じ国名
name_en: Thailand
正式名称: タイ王国
首都: バンコク
言語: …
通貨: …
宗教: …
時差: …
飛行時間: …
ビザ: …                    ← 日本国籍で観光する場合
電圧・プラグ: …
チップ: …
ベストシーズン: …
治安の目安: …
---

## 概要
## 主な観光スポット          ← 「#### 地域名」で地域ごとに分ける。先頭に「地域ボタン: 節の名前」と書くと、その節に地域を選ぶボタンが付く
### スポット名（場所）｜English name   ← スポットごとにカードで表示（｜の後ろは英語名として小さく併記）
公式：[名前](URL)／[名前](URL)       ← スポットの説明の次の行に書くと「公式サイト」のリンクになる
## 知っておくべきこと        ← 行頭「- 」で箇条書き
## マナー・タブー
## 食べ物・名物
## 治安・健康
## お金・支払い
## 旅のヒント
```

## 手元で確認する

```
node scripts/build.mjs      # _site/ に書き出し
cd _site && python3 -m http.server
```

## 最初の公開設定（1回だけ）

リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にします。
