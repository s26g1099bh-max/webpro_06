# 開発者向け仕様書: トレーニング種目図鑑システム（/exercise）

この文書は，トレーニング種目図鑑システムを開発・改良する人に向けた仕様書である．3システム共通の事項は [spec.md](spec.md) にもまとめているが，このシステムについてはこの文書だけで分かるように書いている．

## 1. 概要

筋トレの種目を，鍛える部位や使う器具，フォームのポイントと一緒に調べられる図鑑である．筋トレ記録と違って日付は持たず，説明文（フォームのポイント）が長めになる．初期データは6件ある．

- 一覧表示，詳細表示，新規登録，編集，削除ができる．
- サーバは `report.js`（Node.js + Express），画面は EJS テンプレートと静的な HTML で作っている．
- データは `report.js` の変数 `exercise`（オブジェクトの配列）に保持する．ファイルやデータベースには保存しないので，サーバを再起動すると初期データに戻る．

関係するファイルは次のとおりである．

ファイル | 役割
-|-
[report.js](report.js) | サーバ本体．ルーティング，データ，入力チェック（`readExercise`）
[views/exercise.ejs](views/exercise.ejs) | 一覧画面
[views/exercise_detail.ejs](views/exercise_detail.ejs) | 詳細画面
[views/exercise_edit.ejs](views/exercise_edit.ejs) | 編集画面
[public/exercise_new.html](public/exercise_new.html) | 新規登録画面
[views/report_error.ejs](views/report_error.ejs) | エラー画面（3システム共通）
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
`name` | 文字列 | 種目名 | 必須．前後の空白を除いて1文字以上 | "ベンチプレス"
`part` | 文字列 | 主に鍛える部位 | 必須．胸/背中/脚/肩/腕/腹 のどれか | "胸"
`equipment` | 文字列 | 使う器具 | 必須．バーベル/ダンベル/マシン/自重 のどれか | "バーベル"
`level` | 数値 | 難易度 | 必須．1，2，3 のどれか | 2
`point` | 文字列 | フォームのポイント（改行も可） | 必須．前後の空白を除いて1文字以上 | "肩甲骨を寄せて胸を張り，バーを胸の位置まで下ろす．"

- `id` は，登録されているデータの `id` の最大値+1 にする（`nextId` 関数．データが0件なら1）．いま残っているデータとは重複しないが，`id` が最大のデータを削除すると，次の登録で同じ値がもう一度使われる．
- フォームから届く値は文字列なので，前後の空白を除いてから調べ，数値の項目は `Number()` で数値に変換して保存する．
- 文字数や数値の上限は決めていない．

選択肢は `report.js` の定数で持っている．

定数 | 値
-|-
`parts`（部位） | 胸，背中，脚，肩，腕，腹
`equipments`（器具） | バーベル，ダンベル，マシン，自重
`levels`（難易度） | "1"，"2"，"3"

同じ選択肢を新規登録フォーム `public/exercise_new.html` にも直接書いているので，変えるときは両方を直す必要がある（編集画面は定数から作るので自動で変わる）．

詳細画面のフォームのポイントは，CSS の `white-space: pre-wrap` で入力した改行をそのまま表示し，長い文は折り返す．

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
    state "エラー画面（400）" as error

    [*] --> top
    top --> list: 「トレーニング種目図鑑」のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 種目名のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 「種目を追加する」リンク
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
エラー画面 | 「戻る」リンク | GET `/exercise/create` または GET `/exercise/edit/:number` | 新規登録画面または編集画面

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
エラー | エラー | エラーの内容と，戻るためのリンク

## 5. リソース名ごとの機能の詳細

`:number` を受け取るリソースは，はじめに `exists` 関数で番号を調べる．`0` または先頭が0でない数字の並びで，配列の長さより小さいときだけ「存在する」とする．`abc`，`-1`，`01`，`__proto__` などは存在しない扱いである．

存在しない場合は，ステータス 404 でエラー画面を表示する（メッセージ「該当するデータがありません．」，リンク「一覧に戻る」→ `/exercise`）．このときデータは変更しない．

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
種目名 | `name` | 1行の入力欄
部位 | `part` | 選択欄（`select`）
器具 | `equipment` | 選択欄（`select`）
難易度(1〜3) | `level` | 選択欄（`select`）
フォームのポイント | `point` | 複数行の入力欄（`textarea`）

- 処理: `readExercise` で値を調べる．正しければ `nextId` で `id` を付け，`exercise` の末尾に追加する．
- 正常時: `/exercise` へリダイレクトする（302）．
- エラー時: 追加せず，ステータス 400 でエラー画面を表示する．「戻る」リンクの先は `/exercise/create` で，入力した内容は残らない．

入力は上の項目から順に調べ，最初に条件を満たさなかった項目のメッセージを1つ表示する．値が送られてこない場合や，文字列でない値が送られた場合も，条件を満たさない扱いになる．

項目名 | 400 になる場合 | エラーメッセージ
-|-|-
`name` | 空または空白だけ | 種目名を入力してください．
`part` | 選択肢にない値 | 部位を選択してください．
`equipment` | 選択肢にない値 | 器具を選択してください．
`level` | `1`，`2`，`3` 以外の文字列 | 難易度は 1 から 3 で選択してください．
`point` | 空または空白だけ | フォームのポイントを入力してください．

ブラウザの画面から操作した場合は，HTML の `required` や `min` などの指定で，送信前にブラウザが止めることが多い．サーバ側のチェックは，空白だけの入力や，画面を使わずに直接送られた値にも対応するためのものである．

### GET /exercise/edit/:number

- 受け取るもの: URL の番号 `number`
- 処理: `exercise[number]`と選択肢の定数を `views/exercise_edit.ejs` に渡す．
- 正常時: 現在の値が入った編集画面を表示する（200）．
- エラー時: 番号が存在しなければ 404．

### POST /exercise/update/:number

- 受け取るもの: URL の番号 `number` と，フォームの値（項目と name は POST `/exercise` と同じ）
- 処理: 先に番号を調べ，次に `readExercise` で値を調べる．正しければ `id` を変えずに `exercise[number]` を新しい内容に置き換える．
- 正常時: `/exercise` へリダイレクトする（302）．
- エラー時: 番号が存在しなければ 404．入力が正しくなければ 400 で，更新しない．エラーメッセージは POST `/exercise` と同じで，「戻る」リンクの先は `/exercise/edit/:number` になる．

### GET /exercise/delete/:number

- 受け取るもの: URL の番号 `number`
- 処理: `exercise.splice(number, 1)` で1件を削除する．
- 正常時: `/exercise` へリダイレクトする（302）．確認画面はない．
- エラー時: 番号が存在しなければ 404．
