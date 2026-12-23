# 開発者向け仕様書: プロテイン比較システム（/protein）

この文書は，プロテイン比較システムを開発・改良する人に向けた仕様書である．3システム共通の事項は [spec.md](spec.md) にもまとめているが，このシステムについてはこの文書だけで分かるように書いている．

## 1. 概要

プロテインを価格や成分で比べるためのシステムである．比較が目的なので数値の項目が多い．初期データは5件あり，商品名・メーカー名・数値はすべて架空のものである．

- 一覧表示，詳細表示，新規登録，編集，削除ができる．
- サーバは `report.js`（Node.js + Express），画面は EJS テンプレートと静的な HTML で作っている．
- データは `report.js` の変数 `protein`（オブジェクトの配列）に保持する．ファイルやデータベースには保存しないので，サーバを再起動すると初期データに戻る．

関係するファイルは次のとおりである．

ファイル | 役割
-|-
[report.js](report.js) | サーバ本体．ルーティング，データ，入力チェック（`readProtein`）
[views/protein.ejs](views/protein.ejs) | 一覧画面
[views/protein_detail.ejs](views/protein_detail.ejs) | 詳細画面
[views/protein_edit.ejs](views/protein_edit.ejs) | 編集画面
[public/protein_new.html](public/protein_new.html) | 新規登録画面
[views/report_error.ejs](views/report_error.ejs) | エラー画面（3システム共通）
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
`name` | 文字列 | 商品名 | 必須．前後の空白を除いて1文字以上 | "マッスルホエイ"
`maker` | 文字列 | メーカー名 | 必須．前後の空白を除いて1文字以上 | "サンプル製菓"
`type` | 文字列 | 種類 | 必須．ホエイ/ソイ/カゼイン のどれか | "ホエイ"
`price` | 数値 | 価格（円） | 必須．0以上の整数 | 3980
`weight` | 数値 | 内容量（g） | 必須．1以上の数値 | 1000
`protein` | 数値 | 1食あたりのたんぱく質量（g） | 必須．0以上の数値 | 21
`flavor` | 文字列 | 味 | 必須．前後の空白を除いて1文字以上 | "ココア"

- `id` は，登録されているデータの `id` の最大値+1 にする（`nextId` 関数．データが0件なら1）．いま残っているデータとは重複しないが，`id` が最大のデータを削除すると，次の登録で同じ値がもう一度使われる．
- フォームから届く値は文字列なので，前後の空白を除いてから調べ，数値の項目は `Number()` で数値に変換して保存する．
- 文字数や数値の上限は決めていない．

種類の選択肢は `report.js` の定数で持っている．

定数 | 値
-|-
`types`（種類） | ホエイ，ソイ，カゼイン

同じ選択肢を新規登録フォーム `public/protein_new.html` にも直接書いているので，変えるときは両方を直す必要がある（編集画面は定数から作るので自動で変わる）．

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
    state "エラー画面（400）" as error

    [*] --> top
    top --> list: 「プロテイン比較」のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 商品名のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 「商品を追加する」リンク
    create --> list: 「一覧に戻る」リンク
    create --> add: 「登録」ボタン
    add --> list: リダイレクト
    add --> error: 入力が正しくない
    error --> create: 「戻る」リンク（登録のとき）
    detail --> edit: 「編集」リンク
    edit --> list: 「一覧に戻る」リンク
    edit --> update: 「登録」ボタン
    update --> list: リダイレクト
    update --> error: 入力が正しくない
    error --> edit: 「戻る」リンク（編集のとき）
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
エラー画面 | 「戻る」リンク | GET `/protein/create` または GET `/protein/edit/:number` | 新規登録画面または編集画面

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
一覧 | プロテインの一覧 | 商品名・価格・たんぱく質量の表（商品名が詳細へのリンク），「商品を追加する」「トップに戻る」
詳細 | `商品名`の詳細 | `id` を含む全項目の表，「編集」「削除」「一覧に戻る」
新規登録 | プロテインの新規登録 | 入力欄の表，「登録」ボタン，「一覧に戻る」
編集 | `商品名`の編集 | `id`（表示だけ）と現在の値が入った入力欄の表，「登録」ボタン，「一覧に戻る」
エラー | エラー | エラーの内容と，戻るためのリンク

## 5. リソース名ごとの機能の詳細

`:number` を受け取るリソースは，はじめに `exists` 関数で番号を調べる．`0` または先頭が0でない数字の並びで，配列の長さより小さいときだけ「存在する」とする．`abc`，`-1`，`01`，`__proto__` などは存在しない扱いである．

存在しない場合は，ステータス 404 でエラー画面を表示する（メッセージ「該当するデータがありません．」，リンク「一覧に戻る」→ `/protein`）．このときデータは変更しない．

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
商品名 | `name` | 1行の入力欄
メーカー | `maker` | 1行の入力欄
種類 | `type` | 選択欄（`select`）
価格(円) | `price` | 数値入力（`min="0"`）
内容量(g) | `weight` | 数値入力（`min="1"`，`step="any"`）
たんぱく質(g/食) | `protein` | 数値入力（`min="0"`，`step="any"`）
味 | `flavor` | 1行の入力欄

- 処理: `readProtein` で値を調べる．正しければ `nextId` で `id` を付け，`protein` の末尾に追加する．
- 正常時: `/protein` へリダイレクトする（302）．
- エラー時: 追加せず，ステータス 400 でエラー画面を表示する．「戻る」リンクの先は `/protein/create` で，入力した内容は残らない．

入力は上の項目から順に調べ，最初に条件を満たさなかった項目のメッセージを1つ表示する．値が送られてこない場合や，文字列でない値が送られた場合も，条件を満たさない扱いになる．

項目名 | 400 になる場合 | エラーメッセージ
-|-|-
`name` | 空または空白だけ | 商品名を入力してください．
`maker` | 空または空白だけ | メーカー名を入力してください．
`type` | 選択肢にない値 | 種類を選択してください．
`price` | 空，整数でない，0未満 | 価格は 0 以上の整数で入力してください．
`weight` | 空，数値でない，1未満 | 内容量は 1 以上の数値で入力してください．
`protein` | 空，数値でない，0未満 | たんぱく質量は 0 以上の数値で入力してください．
`flavor` | 空または空白だけ | 味を入力してください．

ブラウザの画面から操作した場合は，HTML の `required` や `min` などの指定で，送信前にブラウザが止めることが多い．サーバ側のチェックは，空白だけの入力や，画面を使わずに直接送られた値にも対応するためのものである．

### GET /protein/edit/:number

- 受け取るもの: URL の番号 `number`
- 処理: `protein[number]`と選択肢の定数を `views/protein_edit.ejs` に渡す．
- 正常時: 現在の値が入った編集画面を表示する（200）．
- エラー時: 番号が存在しなければ 404．

### POST /protein/update/:number

- 受け取るもの: URL の番号 `number` と，フォームの値（項目と name は POST `/protein` と同じ）
- 処理: 先に番号を調べ，次に `readProtein` で値を調べる．正しければ `id` を変えずに `protein[number]` を新しい内容に置き換える．
- 正常時: `/protein` へリダイレクトする（302）．
- エラー時: 番号が存在しなければ 404．入力が正しくなければ 400 で，更新しない．エラーメッセージは POST `/protein` と同じで，「戻る」リンクの先は `/protein/edit/:number` になる．

### GET /protein/delete/:number

- 受け取るもの: URL の番号 `number`
- 処理: `protein.splice(number, 1)` で1件を削除する．
- 正常時: `/protein` へリダイレクトする（302）．確認画面はない．
- エラー時: 番号が存在しなければ 404．
