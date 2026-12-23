# 開発者向け仕様書: トレーニング種目図鑑システム（/exercise）

トレーニング種目図鑑システムを改良する人向けの仕様書である．3システムに共通することは [spec.md](spec.md) にまとめた．

## 1. 概要

筋トレの種目を，鍛える部位や使う器具，フォームのポイントと一緒に調べられる図鑑である．筋トレ記録と違って日付は持たず，説明文（フォームのポイント）が長めになる．初期データは6件ある．

- 一覧表示，詳細表示，新規登録，編集，削除ができる．
- サーバは `report.js`（Node.js + Express），画面は EJS テンプレートと静的な HTML で作っている．
- データは `report.js` の変数 `exercise`（オブジェクトの配列）に保持する．ファイルやデータベースには保存しないので，サーバを再起動すると初期データに戻る．

関係するファイルは次のとおりである．

ファイル | 役割
-|-
[report.js](report.js) | サーバ本体．ルーティングとデータ
[views/exercise.ejs](views/exercise.ejs) | 一覧画面
[views/exercise_detail.ejs](views/exercise_detail.ejs) | 詳細画面
[views/exercise_edit.ejs](views/exercise_edit.ejs) | 編集画面
[public/exercise_new.html](public/exercise_new.html) | 新規登録画面
[views/report_top.ejs](views/report_top.ejs) | トップ画面（3システム共通）
[public/report.css](public/report.css) | 画面の見た目（3システム共通）

## 2. HTTP メソッドとリソース名一覧

機能 | メソッド | リソース名 | 正常時の応答
-|-|-|-
トップ | GET | `/` | トップ画面
一覧 | GET | `/exercise` | 一覧画面
詳細表示 | GET | `/exercise/:number` | 詳細画面
新規登録（フォーム） | GET | `/exercise/create` | `/public/exercise_new.html` へリダイレクト
新規登録（処理） | POST | `/exercise` | 追加して `/exercise` へリダイレクト
編集（フォーム） | GET | `/exercise/edit/:number` | 編集画面
更新（処理） | POST | `/exercise/update/:number` | 更新して `/exercise` へリダイレクト
削除（処理） | GET | `/exercise/delete/:number` | 削除して `/exercise` へリダイレクト

`:number` は配列 `exercise` の添字（0始まり）で，項目の `id` とは別のものである．

## 3. データ構造

配列 `exercise` の1要素が種目1件にあたる．

項目名 | 型 | 説明 | 入力条件 | 例
-|-|-|-|-
`id` | 数値 | 通し番号 | 入力しない（サーバが決める） | 1
`name` | 文字列 | 種目名 | 必須 | "ベンチプレス"
`part` | 文字列 | 主に鍛える部位 | 必須．胸/背中/脚/肩/腕/腹 のどれかを書く | "胸"
`equipment` | 文字列 | 使う器具 | 必須．バーベル/ダンベル/マシン/自重 のどれかを書く | "バーベル"
`level` | 数値 | 難易度 | 必須．1，2，3 のどれか（整数） | 2
`point` | 文字列 | フォームのポイント | 必須 | "肩甲骨を寄せて胸を張り，バーを胸の位置まで下ろす．"

- `id` は，追加のたびに変数 `exerciseId`（最後に付けた番号．初期値は 6）を1増やして付ける．削除しても，同じ番号がもう一度使われることはない．
- フォームから届く値は文字列なので，数値の項目は `Number()` で数値に変換して保存する．
- 入力条件はブラウザ側（HTML の `required` と `type`）で調べる．サーバ側では調べない．数値入力は `step` を指定していないので，整数だけを入力できる．値の範囲や文字数の上限は決めていない．

部位と器具は文字を入力する欄で，候補は画面の項目名に書いている．候補以外の値も登録できる．

## 4. ページ遷移

### ページ遷移図

```mermaid
stateDiagram-v2
    state "トップ<br>GET /" as top
    state "一覧表示<br>GET /exercise" as list
    state "詳細表示<br>GET /exercise/:number" as detail
    state "新規登録画面<br>GET /exercise/create" as create
    state "新規登録処理<br>POST /exercise" as add
    state "編集画面<br>GET /exercise/edit/:number" as edit
    state "更新処理<br>POST /exercise/update/:number" as update
    state "削除処理<br>GET /exercise/delete/:number" as del

    [*] --> top
    top --> list: 「トレーニング種目図鑑」のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 種目名のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 「種目を追加する」リンク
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
トップ | 「トレーニング種目図鑑」リンク | GET `/exercise` | 一覧
一覧 | 種目名のリンク | GET `/exercise/:number` | 詳細
一覧 | 「種目を追加する」リンク | GET `/exercise/create` | 新規登録画面
一覧 | 「トップに戻る」リンク | GET `/` | トップ
詳細 | 「編集」リンク | GET `/exercise/edit/:number` | 編集画面
詳細 | 「削除」リンク | GET `/exercise/delete/:number` | 削除して一覧
詳細 | 「一覧に戻る」リンク | GET `/exercise` | 一覧
新規登録画面 | 「登録」ボタン | POST `/exercise` | 追加して一覧
新規登録画面 | 「一覧に戻る」リンク | GET `/exercise` | 一覧
編集画面 | 「登録」ボタン | POST `/exercise/update/:number` | 更新して一覧
編集画面 | 「一覧に戻る」リンク | GET `/exercise` | 一覧

### 追加・編集・削除の後に表示する内容

どれも処理の後に `/exercise` へリダイレクト（ステータス 302）し，変更後の一覧を表示する．

操作 | 一覧の表示
-|-
追加 | 追加した種目が一番下に増えている
編集 | 編集した種目が同じ位置のまま，新しい内容になっている
削除 | 削除した種目がなくなり，後ろの種目が1つずつ前に詰まる

POST の応答で直接画面を返さずリダイレクトするので，一覧で再読み込みしても同じ登録がもう一度送られることはない．

### ページの構成

画面 | 見出し | 内容
-|-|-
一覧 | トレーニング種目の一覧 | 種目名・部位の表（種目名が詳細へのリンク），「種目を追加する」「トップに戻る」
詳細 | `種目名`の詳細 | `id` を含む全項目の表，「編集」「削除」「一覧に戻る」
新規登録 | 種目の新規登録 | 入力欄の表，「登録」ボタン，「一覧に戻る」
編集 | `種目名`の編集 | `id`（表示だけ）と現在の値が入った入力欄の表，「登録」ボタン，「一覧に戻る」

## 5. リソース名ごとの機能の詳細

詳細・編集・更新・削除は，はじめに URL の番号を `Number()` で数値にして `exercise[number]` を取り出し，データがあるかを調べる．`999`，`-1`，`1.5` はその位置にデータがなく，`abc` や `length` は数値にすると `NaN` になるので，どれも「存在しない」扱いになる．

存在しない場合は，ステータス 404 で「該当するデータがありません．」と「一覧に戻る」リンク（→ `/exercise`）を返す．テンプレートは使わず，`res.send` で文字列を送る．このときデータは変更しない．

### GET /

- 受け取るもの: なし
- 処理: `views/report_top.ejs` を表示する．
- 正常時: 3システムの一覧へのリンクを表示する（200）．

### GET /exercise

- 受け取るもの: なし
- 処理: `exercise` の全件を `views/exercise.ejs` に渡す．テンプレート側で0から番号を数え，詳細へのリンク `/exercise/番号` を作る．
- 正常時: 種目名・部位の表を表示する（200）．
- エラー時: なし

### GET /exercise/:number

- 受け取るもの: URL の番号 `number`
- 処理: `exercise[number]` を `views/exercise_detail.ejs` に渡す．
- 正常時: 種目の全項目と，「編集」「削除」「一覧に戻る」のリンクを表示する（200）．
- エラー時: 番号が存在しなければ 404．

### GET /exercise/create

- 受け取るもの: なし
- 処理: `/public/exercise_new.html` へリダイレクトする．
- 正常時: 302 の後，新規登録画面を表示する．
- エラー時: なし

このルートは `/exercise/:number` より前に定義している．後に置くと `create` が番号として扱われてしまう．

### POST /exercise

- 受け取るもの: フォームの値（`application/x-www-form-urlencoded`）

画面の項目名 | name | 入力欄
-|-|-
種目名 | `name` | 1行の入力欄（`required`）
部位(胸/背中/脚/肩/腕/腹) | `part` | 1行の入力欄（`required`）
器具(バーベル/ダンベル/マシン/自重) | `equipment` | 1行の入力欄（`required`）
難易度(1〜3) | `level` | 数値入力（`required`）
フォームのポイント | `point` | 1行の入力欄（`required`）

- 処理: `exerciseId` を1増やして `id` にし，受け取った値と一緒に `exercise` の末尾に追加する．
- 正常時: `/exercise` へリダイレクトする（302）．
- エラー時: なし．空欄などは送信前にブラウザが止めるが，サーバでは調べないので，telnet や curl で直接送られた値はそのまま登録される．

### GET /exercise/edit/:number

- 受け取るもの: URL の番号 `number`
- 処理: `exercise[number]` を `views/exercise_edit.ejs` に渡す．
- 正常時: 現在の値が入った編集画面を表示する（200）．
- エラー時: 番号が存在しなければ 404．

### POST /exercise/update/:number

- 受け取るもの: URL の番号 `number` と，フォームの値（項目と name は POST `/exercise` と同じ）
- 処理: 番号を調べ，データがあれば `exercise[number]` の `id` 以外の項目を，受け取った値で1つずつ上書きする．
- 正常時: `/exercise` へリダイレクトする（302）．
- エラー時: 番号が存在しなければ 404．入力の値はサーバでは調べない．

### GET /exercise/delete/:number

- 受け取るもの: URL の番号 `number`
- 処理: 番号を調べ，データがあれば `exercise.splice(number, 1)` で1件を削除する．
- 正常時: `/exercise` へリダイレクトする（302）．確認画面はない．
- エラー時: 番号が存在しなければ 404．
