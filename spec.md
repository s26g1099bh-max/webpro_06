# 開発者向け仕様書（全体版）

授業「Webプログラミング」の最終レポートで作成した，レポート用システムの仕様書である．
ソースコードは GitHub の https://github.com/s26g1099bh-max/webpro_06 に置いている．

## 1. 仕様書の構成

読む人に合わせて，仕様書を3種類に分けた．

文書 | 読者 | 内容
-|-|-
[spec.md](spec.md)（この文書） | 開発者 | 3システム共通の事項と，各仕様書へのリンク
[spec_training.md](spec_training.md) | 開発者 | 筋トレ記録システムの仕様
[spec_exercise.md](spec_exercise.md) | 開発者 | トレーニング種目図鑑システムの仕様
[spec_protein.md](spec_protein.md) | 開発者 | プロテイン比較システムの仕様
[admin.md](admin.md) | 管理者（サービスを立ち上げる人） | インストール，起動，終了，不具合
[user.md](user.md) | 利用者 | 使い方（代表として筋トレ記録システム）

このほか，作業のタスクリストは [tasks.md](tasks.md)，実装前の設計メモは [report_design.md](report_design.md) にある．設計メモと実装が違う場合は，実装に合わせて書いた仕様書を正とする．

開発者向けの3つの仕様書は，次の同じ構成にしている．

1. 概要
2. HTTP メソッドとリソース名一覧
3. データ構造（項目名・型・説明・入力条件・例）
4. ページ遷移（ページ遷移図，遷移の方法，追加・編集・削除の後の表示，ページの構成）
5. リソース名ごとの機能の詳細（受け取るもの，処理，正常時の表示，エラー時）

## 2. システムの概要

一覧表示をもとにした3つの Web アプリを，1つのサーバプログラム `report.js` で動かす．

システム | リソース名 | 扱うもの | 仕様書
-|-|-|-
筋トレ記録 | `/training` | いつ，どの種目を，どれだけやったか | [spec_training.md](spec_training.md)
トレーニング種目図鑑 | `/exercise` | 種目ごとの部位・器具・難易度・ポイント | [spec_exercise.md](spec_exercise.md)
プロテイン比較 | `/protein` | 商品ごとの価格・内容量・たんぱく質量 | [spec_protein.md](spec_protein.md)

## 3. 3システム共通の事項

### ファイル構成

```text
report.js                  サーバ本体（3システム分）
package.json               使用するパッケージ（express, ejs）
views/
  report_top.ejs           トップ画面（共通）
  report_error.ejs         エラー画面（共通）
  xxx.ejs                  一覧画面
  xxx_detail.ejs           詳細画面
  xxx_edit.ejs             編集画面
public/
  xxx_new.html             新規登録画面
  report.css               画面の見た目（共通）
```

`xxx` は `training`，`exercise`，`protein` のどれかである．リポジトリにある `app*.js` などは授業の演習で作ったもので，このシステムでは使わない．

### 統一した操作（リソース名）

3システムはリソース名とページ遷移をそろえている．`/xxx` を置き換えるだけで同じ操作になる．

機能 | メソッド | リソース名
-|-|-
一覧 | GET | `/xxx`
詳細表示 | GET | `/xxx/:number`
新規登録（フォーム） | GET | `/xxx/create`
新規登録（処理） | POST | `/xxx`
編集（フォーム） | GET | `/xxx/edit/:number`
更新（処理） | POST | `/xxx/update/:number`
削除（処理） | GET | `/xxx/delete/:number`

これに加えて，`GET /` で3システムを選ぶトップ画面を表示する．

### 共通のページ遷移図

```mermaid
stateDiagram-v2
    state "トップ<br>GET /" as top
    state "一覧表示<br>GET /xxx" as list
    state "詳細表示<br>GET /xxx/:number" as detail
    state "新規登録画面<br>GET /xxx/create" as create
    state "新規登録処理<br>POST /xxx" as add
    state "編集画面<br>GET /xxx/edit/:number" as edit
    state "更新処理<br>POST /xxx/update/:number" as update
    state "削除処理<br>GET /xxx/delete/:number" as del

    direction LR
    [*] --> top
    top --> list: システム名のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 名前のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 追加のリンク
    create --> list: 「一覧に戻る」リンク
    create --> add: 「登録」ボタン
    add --> list: リダイレクト
    detail --> edit: 「編集」リンク
    edit --> list: 「一覧に戻る」リンク
    edit --> update: 「登録」ボタン
    update --> list: リダイレクト
    detail --> del: 「削除」リンク
    del --> list: リダイレクト
```

追加・更新・削除の後は，どれも一覧へリダイレクトする．削除は詳細画面から行う．中身を確認してから消せるので，一覧から直接消すより間違いが少ないためである．

### 番号（`:number`）と `id`

- URL の `:number` は配列の添字（0始まり）である．削除すると，後ろのデータの番号が1つずつ前にずれる．
- `id` はデータそのものに付けた番号で，削除しても変わらない．詳細画面と編集画面に表示するだけで，URL には使わない．
- `:number` は `exists` 関数で調べる．`array["length"]` のように添字以外でも値が取れる指定があるので，数字の形かどうかを先に確かめている．

### エラーの扱い

状況 | ステータス | 画面の表示
-|-|-
存在しない番号で詳細・編集・更新・削除を要求した | 404 | 「該当するデータがありません．」と「一覧に戻る」リンク
追加・更新で入力が正しくない | 400 | 項目ごとのメッセージと「戻る」リンク

エラー画面は3システムとも `views/report_error.ejs` を使う．`report.js` で定義していないリソース名には，Express の標準の 404 が返る．

### 共通の関数

関数 | 役割
-|-
`exists(array, number)` | URL の番号が配列に存在するか調べる
`toText(value)` | 前後の空白を除いた文字列にする．文字列でなければ `null`
`isNumber(text, min)` | `min` 以上の数値か調べる
`isInteger(text, min)` | `min` 以上の整数か調べる
`nextId(array)` | 次の `id`（最大値+1）を返す
`notFound(res, list)` | 404 のエラー画面を返す
`badRequest(res, message, url)` | 400 のエラー画面を返す

### 改良するときの注意

- 項目を増やすときは，そのシステムの初期データ，`readXxx` 関数，一覧・詳細・編集の EJS，新規登録の HTML を直す．
- 部位・器具・難易度・種類の選択肢は，`report.js` と `public/*_new.html` の2か所にある．両方を直す．
- 画面に値を出すときは EJS の `<%= %>` を使う．HTML の記号がエスケープされるので，入力された文字がタグとして実行されない．

## 4. 授業で説明していない技術

授業スライド（第2〜13回）の本文テキストを検索して，説明が見当たらなかった技術を挙げる．図の中の文字などは検索できていない可能性がある．

技術 | 概要 | 使っている場所 | 採用した理由
-|-|-|-
正規表現 | 文字列が決まった形かを調べる書き方 | `exists` の番号の確認，日付の形の確認 | 「数字だけ」「4桁-2桁-2桁」という形の確認を短く書けるため
サーバ側の入力チェック（`trim`，`typeof`，`includes`，`Number.isFinite`，`Number.isInteger`） | 受け取った値を，保存する前にサーバで調べる | `toText`，`isNumber`，`isInteger`，`readXxx` | ブラウザ側の指定だけでは，空白だけの入力や直接送られた値を防げないため
ステータス 400（Bad Request） | 要求の内容が正しくないことを表す応答 | `badRequest` | 存在しない場合の 404 と，入力の誤りを区別するため
`Date` と `toISOString` | 日付を扱うオブジェクトと，`YYYY-MM-DD` で始まる文字列への変換 | `readTraining` | 2026-02-30 のような実在しない日付は別の日にずれるので，変換後の文字列と比べて見つけるため
配列の `reduce` | 配列の要素を順に処理して1つの値にまとめる | `nextId` | `id` の最大値を求めるため
`select`，`option`（`selected`），`textarea` | 選択欄と複数行の入力欄 | 新規登録画面と編集画面 | 決まった候補から選ぶ項目の打ち間違いを防ぎ，長い文章やメモを改行して書けるようにするため
`input` の `min`，`step` 属性 | 数値入力で許す下限と刻み | 新規登録画面と編集画面 | 明らかに誤った値を送信前に止め，小数の重量なども入力できるようにするため
CSS | HTML の見た目を指定する言語（授業では利用してよいとされているが，書き方の説明は見当たらなかった） | `public/report.css` | 表に罫線を付けて読みやすくし，3システムの見た目をそろえるため
