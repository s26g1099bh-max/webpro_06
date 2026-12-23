# 開発者向け仕様書: 筋トレ記録システム（/training）

筋トレ記録システムを改良する人向けの仕様書である．3システムに共通することは [spec.md](spec.md) にまとめた．

## 1. 概要

トレーニングで何をどれだけやったかを記録し，あとから見返すためのシステムである．自分の伸びを確認したい人が使うことを考えている．日付と数値（重量・回数・セット数）を中心に記録する．初期データは5件ある．

- 一覧表示，詳細表示，新規登録，編集，削除ができる．
- サーバは `report.js`（Node.js + Express），画面は EJS テンプレートと静的な HTML で作っている．
- データは `report.js` の変数 `training`（オブジェクトの配列）に保持する．ファイルやデータベースには保存しないので，サーバを再起動すると初期データに戻る．

関係するファイルは次のとおりである．

ファイル | 役割
-|-
[report.js](report.js) | サーバ本体．ルーティングとデータ
[views/training.ejs](views/training.ejs) | 一覧画面
[views/training_detail.ejs](views/training_detail.ejs) | 詳細画面
[views/training_edit.ejs](views/training_edit.ejs) | 編集画面
[public/training_new.html](public/training_new.html) | 新規登録画面
[views/report_top.ejs](views/report_top.ejs) | トップ画面（3システム共通）
[public/report.css](public/report.css) | 画面の見た目（3システム共通）

## 2. HTTP メソッドとリソース名一覧

機能 | メソッド | リソース名 | 正常時の応答
-|-|-|-
トップ | GET | `/` | トップ画面
一覧 | GET | `/training` | 一覧画面
詳細表示 | GET | `/training/:number` | 詳細画面
新規登録（フォーム） | GET | `/training/create` | `/public/training_new.html` へリダイレクト
新規登録（処理） | POST | `/training` | 追加して `/training` へリダイレクト
編集（フォーム） | GET | `/training/edit/:number` | 編集画面
更新（処理） | POST | `/training/update/:number` | 更新して `/training` へリダイレクト
削除（処理） | GET | `/training/delete/:number` | 削除して `/training` へリダイレクト

`:number` は配列 `training` の添字（0始まり）で，項目の `id` とは別のものである．

## 3. データ構造

配列 `training` の1要素が記録1件にあたる．

項目名 | 型 | 説明 | 入力条件 | 例
-|-|-|-|-
`id` | 数値 | 通し番号 | 入力しない（サーバが決める） | 1
`date` | 文字列 | 実施日 | 必須．日付（`YYYY-MM-DD` の形で保存する） | "2026-11-27"
`exercise` | 文字列 | 種目名 | 必須 | "ベンチプレス"
`weight` | 数値 | 重量（kg，自重は0） | 必須．整数 | 50
`reps` | 数値 | 1セットの回数 | 必須．整数 | 10
`sets` | 数値 | セット数 | 必須．整数 | 3
`memo` | 文字列 | メモ | 任意（空でよい） | "最後の1回がきつかった"

- `id` は，追加のたびに変数 `trainingId`（最後に付けた番号．初期値は 5）を1増やして付ける．削除しても，同じ番号がもう一度使われることはない．
- フォームから届く値は文字列なので，数値の項目は `Number()` で数値に変換して保存する．
- 入力条件はブラウザ側（HTML の `required` と `type`）で調べる．サーバ側では調べない．数値入力は `step` を指定していないので，整数だけを入力できる．値の範囲や文字数の上限は決めていない．

## 4. ページ遷移

### ページ遷移図

```mermaid
stateDiagram-v2
    state "トップ<br>GET /" as top
    state "一覧表示<br>GET /training" as list
    state "詳細表示<br>GET /training/:number" as detail
    state "新規登録画面<br>GET /training/create" as create
    state "新規登録処理<br>POST /training" as add
    state "編集画面<br>GET /training/edit/:number" as edit
    state "更新処理<br>POST /training/update/:number" as update
    state "削除処理<br>GET /training/delete/:number" as del

    [*] --> top
    top --> list: 「筋トレ記録」のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 種目名のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 「記録を追加する」リンク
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

### 遷移の方法

遷移元 | 操作 | メソッドとリソース名 | 遷移先
-|-|-|-
トップ | 「筋トレ記録」リンク | GET `/training` | 一覧
一覧 | 種目名のリンク | GET `/training/:number` | 詳細
一覧 | 「記録を追加する」リンク | GET `/training/create` | 新規登録画面
一覧 | 「トップに戻る」リンク | GET `/` | トップ
詳細 | 「編集」リンク | GET `/training/edit/:number` | 編集画面
詳細 | 「削除」リンク | GET `/training/delete/:number` | 削除して一覧
詳細 | 「一覧に戻る」リンク | GET `/training` | 一覧
新規登録画面 | 「登録」ボタン | POST `/training` | 追加して一覧
新規登録画面 | 「一覧に戻る」リンク | GET `/training` | 一覧
編集画面 | 「登録」ボタン | POST `/training/update/:number` | 更新して一覧
編集画面 | 「一覧に戻る」リンク | GET `/training` | 一覧

### 追加・編集・削除の後に表示する内容

どれも処理の後に `/training` へリダイレクト（ステータス 302）し，変更後の一覧を表示する．

操作 | 一覧の表示
-|-
追加 | 追加した記録が一番下に増えている
編集 | 編集した記録が同じ位置のまま，新しい内容になっている
削除 | 削除した記録がなくなり，後ろの記録が1つずつ前に詰まる

POST の応答で直接画面を返さずリダイレクトするので，一覧で再読み込みしても同じ登録がもう一度送られることはない．

### ページの構成

画面 | 見出し | 内容
-|-|-
一覧 | 筋トレ記録の一覧 | 日付・種目・重量の表（種目が詳細へのリンク），「記録を追加する」「トップに戻る」
詳細 | `実施日 種目`の詳細 | `id` を含む全項目の表，「編集」「削除」「一覧に戻る」
新規登録 | 筋トレ記録の新規登録 | 入力欄の表，「登録」ボタン，「一覧に戻る」
編集 | `実施日 種目`の編集 | `id`（表示だけ）と現在の値が入った入力欄の表，「登録」ボタン，「一覧に戻る」

## 5. リソース名ごとの機能の詳細

詳細・編集・更新・削除は，はじめに URL の番号を `Number()` で数値にして `training[number]` を取り出し，データがあるかを調べる．`999`，`-1`，`1.5` はその位置にデータがなく，`abc` や `length` は数値にすると `NaN` になるので，どれも「存在しない」扱いになる．

存在しない場合は，ステータス 404 で「該当するデータがありません．」と「一覧に戻る」リンク（→ `/training`）を返す．テンプレートは使わず，`res.send` で文字列を送る．このときデータは変更しない．

### GET /

- 受け取るもの: なし
- 処理: `views/report_top.ejs` を表示する．
- 正常時: 3システムの一覧へのリンクを表示する（200）．

### GET /training

- 受け取るもの: なし
- 処理: `training` の全件を `views/training.ejs` に渡す．テンプレート側で0から番号を数え，詳細へのリンク `/training/番号` を作る．
- 正常時: 日付・種目・重量の表を表示する（200）．
- エラー時: なし

### GET /training/:number

- 受け取るもの: URL の番号 `number`
- 処理: `training[number]` を `views/training_detail.ejs` に渡す．
- 正常時: 記録の全項目と，「編集」「削除」「一覧に戻る」のリンクを表示する（200）．
- エラー時: 番号が存在しなければ 404．

### GET /training/create

- 受け取るもの: なし
- 処理: `/public/training_new.html` へリダイレクトする．
- 正常時: 302 の後，新規登録画面を表示する．
- エラー時: なし

このルートは `/training/:number` より前に定義している．後に置くと `create` が番号として扱われてしまう．

### POST /training

- 受け取るもの: フォームの値（`application/x-www-form-urlencoded`）

画面の項目名 | name | 入力欄
-|-|-
実施日 | `date` | 日付入力（`type="date"`，`required`）
種目 | `exercise` | 1行の入力欄（`required`）
重量(kg，自重は0) | `weight` | 数値入力（`required`）
回数 | `reps` | 数値入力（`required`）
セット数 | `sets` | 数値入力（`required`）
メモ | `memo` | 1行の入力欄

- 処理: `trainingId` を1増やして `id` にし，受け取った値と一緒に `training` の末尾に追加する．
- 正常時: `/training` へリダイレクトする（302）．
- エラー時: なし．空欄などは送信前にブラウザが止めるが，サーバでは調べないので，telnet や curl で直接送られた値はそのまま登録される．

### GET /training/edit/:number

- 受け取るもの: URL の番号 `number`
- 処理: `training[number]` を `views/training_edit.ejs` に渡す．
- 正常時: 現在の値が入った編集画面を表示する（200）．
- エラー時: 番号が存在しなければ 404．

### POST /training/update/:number

- 受け取るもの: URL の番号 `number` と，フォームの値（項目と name は POST `/training` と同じ）
- 処理: 番号を調べ，データがあれば `training[number]` の `id` 以外の項目を，受け取った値で1つずつ上書きする．
- 正常時: `/training` へリダイレクトする（302）．
- エラー時: 番号が存在しなければ 404．入力の値はサーバでは調べない．

### GET /training/delete/:number

- 受け取るもの: URL の番号 `number`
- 処理: 番号を調べ，データがあれば `training.splice(number, 1)` で1件を削除する．
- 正常時: `/training` へリダイレクトする（302）．確認画面はない．
- エラー時: 番号が存在しなければ 404．
