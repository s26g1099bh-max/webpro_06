# 開発者向け仕様書: プロテイン比較システム（/protein）

プロテイン比較システムを改良する人向けの仕様書である．3システムに共通することは [spec.md](spec.md) にまとめた．

## 1. 概要

プロテインを価格や成分で比べるためのシステムである．比較が目的なので数値の項目が多い．初期データは5件あり，商品名・メーカー名・数値はすべて架空のものである．

- 一覧表示，詳細表示，新規登録，編集，削除ができる．
- サーバは `report.js`（Node.js + Express），画面は EJS テンプレートと静的な HTML で作っている．
- データは `report.js` の変数 `protein`（オブジェクトの配列）に保持する．ファイルやデータベースには保存しないので，サーバを再起動すると初期データに戻る．

関係するファイルは次のとおりである．

ファイル | 役割
-|-
[report.js](report.js) | サーバ本体．ルーティングとデータ
[views/protein.ejs](views/protein.ejs) | 一覧画面
[views/protein_detail.ejs](views/protein_detail.ejs) | 詳細画面
[views/protein_edit.ejs](views/protein_edit.ejs) | 編集画面
[public/protein_new.html](public/protein_new.html) | 新規登録画面
[views/report_top.ejs](views/report_top.ejs) | トップ画面（3システム共通）
[public/report.css](public/report.css) | 画面の見た目（3システム共通）

## 2. HTTP メソッドとリソース名一覧

機能 | メソッド | リソース名 | 正常時の応答
-|-|-|-
トップ | GET | `/` | トップ画面
一覧 | GET | `/protein` | 一覧画面
詳細表示 | GET | `/protein/:number` | 詳細画面
新規登録（フォーム） | GET | `/protein/create` | `/public/protein_new.html` へリダイレクト
新規登録（処理） | POST | `/protein` | 追加して `/protein` へリダイレクト
編集（フォーム） | GET | `/protein/edit/:number` | 編集画面
更新（処理） | POST | `/protein/update/:number` | 更新して `/protein` へリダイレクト
削除（処理） | GET | `/protein/delete/:number` | 削除して `/protein` へリダイレクト

`:number` は配列 `protein` の添字（0始まり）で，項目の `id` とは別のものである．

## 3. データ構造

配列 `protein` の1要素が商品1件にあたる．

項目名 | 型 | 説明 | 入力条件 | 例
-|-|-|-|-
`id` | 数値 | 通し番号 | 入力しない（サーバが決める） | 1
`name` | 文字列 | 商品名 | 必須 | "マッスルホエイ"
`maker` | 文字列 | メーカー名 | 必須 | "サンプル製菓"
`type` | 文字列 | 種類 | 必須．ホエイ/ソイ/カゼイン のどれかを書く | "ホエイ"
`price` | 数値 | 価格（円） | 必須．整数 | 3980
`weight` | 数値 | 内容量（g） | 必須．整数 | 1000
`protein` | 数値 | 1食あたりのたんぱく質量（g） | 必須．整数 | 21
`flavor` | 文字列 | 味 | 必須 | "ココア"

- `id` は，追加のたびに変数 `proteinId`（最後に付けた番号．初期値は 5）を1増やして付ける．削除しても，同じ番号がもう一度使われることはない．
- フォームから届く値は文字列なので，数値の項目は `Number()` で数値に変換して保存する．
- 入力条件はブラウザ側（HTML の `required` と `type`）で調べる．サーバ側では調べない．数値入力は `step` を指定していないので，整数だけを入力できる．値の範囲や文字数の上限は決めていない．

種類は文字を入力する欄で，候補は画面の項目名に書いている．候補以外の値も登録できる．

1g あたりの値段は `price` と `weight` から計算できるので，項目としては持っていない（画面にも表示していない）．

## 4. ページ遷移

### ページ遷移図

```mermaid
stateDiagram-v2
    state "トップ<br>GET /" as top
    state "一覧表示<br>GET /protein" as list
    state "詳細表示<br>GET /protein/:number" as detail
    state "新規登録画面<br>GET /protein/create" as create
    state "新規登録処理<br>POST /protein" as add
    state "編集画面<br>GET /protein/edit/:number" as edit
    state "更新処理<br>POST /protein/update/:number" as update
    state "削除処理<br>GET /protein/delete/:number" as del

    [*] --> top
    top --> list: 「プロテイン比較」のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 商品名のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 「商品を追加する」リンク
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
トップ | 「プロテイン比較」リンク | GET `/protein` | 一覧
一覧 | 商品名のリンク | GET `/protein/:number` | 詳細
一覧 | 「商品を追加する」リンク | GET `/protein/create` | 新規登録画面
一覧 | 「トップに戻る」リンク | GET `/` | トップ
詳細 | 「編集」リンク | GET `/protein/edit/:number` | 編集画面
詳細 | 「削除」リンク | GET `/protein/delete/:number` | 削除して一覧
詳細 | 「一覧に戻る」リンク | GET `/protein` | 一覧
新規登録画面 | 「登録」ボタン | POST `/protein` | 追加して一覧
新規登録画面 | 「一覧に戻る」リンク | GET `/protein` | 一覧
編集画面 | 「登録」ボタン | POST `/protein/update/:number` | 更新して一覧
編集画面 | 「一覧に戻る」リンク | GET `/protein` | 一覧

### 追加・編集・削除の後に表示する内容

どれも処理の後に `/protein` へリダイレクト（ステータス 302）し，変更後の一覧を表示する．

操作 | 一覧の表示
-|-
追加 | 追加した商品が一番下に増えている
編集 | 編集した商品が同じ位置のまま，新しい内容になっている
削除 | 削除した商品がなくなり，後ろの商品が1つずつ前に詰まる

POST の応答で直接画面を返さずリダイレクトするので，一覧で再読み込みしても同じ登録がもう一度送られることはない．

### ページの構成

画面 | 見出し | 内容
-|-|-
一覧 | プロテインの一覧 | 商品名・価格(円)・たんぱく質(g/食)の表（商品名が詳細へのリンク），「商品を追加する」「トップに戻る」
詳細 | `商品名`の詳細 | `id` を含む全項目の表，「編集」「削除」「一覧に戻る」
新規登録 | プロテインの新規登録 | 入力欄の表，「登録」ボタン，「一覧に戻る」
編集 | `商品名`の編集 | `id`（表示だけ）と現在の値が入った入力欄の表，「登録」ボタン，「一覧に戻る」

## 5. リソース名ごとの機能の詳細

詳細・編集・更新・削除は，はじめに URL の番号を `Number()` で数値にして `protein[number]` を取り出し，データがあるかを調べる．`999`，`-1`，`1.5` はその位置にデータがなく，`abc` や `length` は数値にすると `NaN` になるので，どれも「存在しない」扱いになる．

存在しない場合は，ステータス 404 で「該当するデータがありません．」と「一覧に戻る」リンク（→ `/protein`）を返す．テンプレートは使わず，`res.send` で文字列を送る．このときデータは変更しない．

### GET /

- 受け取るもの: なし
- 処理: `views/report_top.ejs` を表示する．
- 正常時: 3システムの一覧へのリンクを表示する（200）．

### GET /protein

- 受け取るもの: なし
- 処理: `protein` の全件を `views/protein.ejs` に渡す．テンプレート側で0から番号を数え，詳細へのリンク `/protein/番号` を作る．
- 正常時: 商品名・価格・たんぱく質量の表を表示する（200）．
- エラー時: なし

### GET /protein/:number

- 受け取るもの: URL の番号 `number`
- 処理: `protein[number]` を `views/protein_detail.ejs` に渡す．
- 正常時: 商品の全項目と，「編集」「削除」「一覧に戻る」のリンクを表示する（200）．
- エラー時: 番号が存在しなければ 404．

### GET /protein/create

- 受け取るもの: なし
- 処理: `/public/protein_new.html` へリダイレクトする．
- 正常時: 302 の後，新規登録画面を表示する．
- エラー時: なし

このルートは `/protein/:number` より前に定義している．後に置くと `create` が番号として扱われてしまう．

### POST /protein

- 受け取るもの: フォームの値（`application/x-www-form-urlencoded`）

画面の項目名 | name | 入力欄
-|-|-
商品名 | `name` | 1行の入力欄（`required`）
メーカー | `maker` | 1行の入力欄（`required`）
種類(ホエイ/ソイ/カゼイン) | `type` | 1行の入力欄（`required`）
価格(円) | `price` | 数値入力（`required`）
内容量(g) | `weight` | 数値入力（`required`）
たんぱく質(g/食) | `protein` | 数値入力（`required`）
味 | `flavor` | 1行の入力欄（`required`）

- 処理: `proteinId` を1増やして `id` にし，受け取った値と一緒に `protein` の末尾に追加する．たんぱく質量は，配列と名前が重ならないように変数 `gram` で受け取る．
- 正常時: `/protein` へリダイレクトする（302）．
- エラー時: なし．空欄などは送信前にブラウザが止めるが，サーバでは調べないので，telnet や curl で直接送られた値はそのまま登録される．

### GET /protein/edit/:number

- 受け取るもの: URL の番号 `number`
- 処理: `protein[number]` を `views/protein_edit.ejs` に渡す．
- 正常時: 現在の値が入った編集画面を表示する（200）．
- エラー時: 番号が存在しなければ 404．

### POST /protein/update/:number

- 受け取るもの: URL の番号 `number` と，フォームの値（項目と name は POST `/protein` と同じ）
- 処理: 番号を調べ，データがあれば `protein[number]` の `id` 以外の項目を，受け取った値で1つずつ上書きする．
- 正常時: `/protein` へリダイレクトする（302）．
- エラー時: 番号が存在しなければ 404．入力の値はサーバでは調べない．

### GET /protein/delete/:number

- 受け取るもの: URL の番号 `number`
- 処理: 番号を調べ，データがあれば `protein.splice(number, 1)` で1件を削除する．
- 正常時: `/protein` へリダイレクトする（302）．確認画面はない．
- エラー時: 番号が存在しなければ 404．
