# 開発者向け仕様書: 筋トレ記録システム（/training）

この文書は，筋トレ記録システムを開発・改良する人に向けた仕様書である．3システム共通の事項は [spec.md](spec.md) にもまとめているが，このシステムについてはこの文書だけで分かるように書いている．

## 1. 概要

日々のトレーニングで「何を，どれだけやったか」を記録し，あとから見返すためのシステムである．利用者は自分の伸びを確認したい人を想定している．扱うのは日付と数値（重量・回数・セット数）が中心である．初期データは5件ある．

- 一覧表示，詳細表示，新規登録，編集，削除ができる．
- サーバは `report.js`（Node.js + Express），画面は EJS テンプレートと静的な HTML で作っている．
- データは `report.js` の変数 `training`（オブジェクトの配列）に保持する．ファイルやデータベースには保存しないので，サーバを再起動すると初期データに戻る．

関係するファイルは次のとおりである．

ファイル | 役割
-|-
[report.js](report.js) | サーバ本体．ルーティング，データ，入力チェック（`readTraining`）
[views/training.ejs](views/training.ejs) | 一覧画面
[views/training_detail.ejs](views/training_detail.ejs) | 詳細画面
[views/training_edit.ejs](views/training_edit.ejs) | 編集画面
[public/training_new.html](public/training_new.html) | 新規登録画面
[views/report_error.ejs](views/report_error.ejs) | エラー画面（3システム共通）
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
`date` | 文字列 | 実施日 | 必須．`YYYY-MM-DD` の形で，実在する日付 | "2026-11-27"
`exercise` | 文字列 | 種目名 | 必須．前後の空白を除いて1文字以上 | "ベンチプレス"
`weight` | 数値 | 重量（kg，自重は0） | 必須．0以上の数値 | 50
`reps` | 数値 | 1セットの回数 | 必須．1以上の整数 | 10
`sets` | 数値 | セット数 | 必須．1以上の整数 | 3
`memo` | 文字列 | メモ | 任意（空でよい）．文字列であること | "最後の1回がきつかった"

- `id` は，登録されているデータの `id` の最大値+1 にする（`nextId` 関数．データが0件なら1）．いま残っているデータとは重複しないが，`id` が最大のデータを削除すると，次の登録で同じ値がもう一度使われる．
- フォームから届く値は文字列なので，前後の空白を除いてから調べ，数値の項目は `Number()` で数値に変換して保存する．
- 文字数や数値の上限は決めていない．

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
    state "エラー画面（400）" as error

    [*] --> top
    top --> list: 「筋トレ記録」のリンク
    list --> top: 「トップに戻る」リンク
    list --> detail: 種目名のリンク
    detail --> list: 「一覧に戻る」リンク
    list --> create: 「記録を追加する」リンク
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
エラー画面 | 「戻る」リンク | GET `/training/create` または GET `/training/edit/:number` | 新規登録画面または編集画面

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
エラー | エラー | エラーの内容と，戻るためのリンク

## 5. リソース名ごとの機能の詳細

`:number` を受け取るリソースは，はじめに `exists` 関数で番号を調べる．`0` または先頭が0でない数字の並びで，配列の長さより小さいときだけ「存在する」とする．`abc`，`-1`，`01`，`__proto__` などは存在しない扱いである．

存在しない場合は，ステータス 404 でエラー画面を表示する（メッセージ「該当するデータがありません．」，リンク「一覧に戻る」→ `/training`）．このときデータは変更しない．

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
実施日 | `date` | 日付入力（`type="date"`）
種目 | `exercise` | 1行の入力欄
重量(kg，自重は0) | `weight` | 数値入力（`min="0"`，`step="any"`）
回数 | `reps` | 数値入力（`min="1"`）
セット数 | `sets` | 数値入力（`min="1"`）
メモ | `memo` | 複数行の入力欄（`textarea`）

- 処理: `readTraining` で値を調べる．正しければ `nextId` で `id` を付け，`training` の末尾に追加する．
- 正常時: `/training` へリダイレクトする（302）．
- エラー時: 追加せず，ステータス 400 でエラー画面を表示する．「戻る」リンクの先は `/training/create` で，入力した内容は残らない．

入力は上の項目から順に調べ，最初に条件を満たさなかった項目のメッセージを1つ表示する．値が送られてこない場合や，文字列でない値が送られた場合も，条件を満たさない扱いになる（`memo` は送られてこなければ空文字にする）．

項目名 | 400 になる場合 | エラーメッセージ
-|-|-
`date` | 形が `YYYY-MM-DD` でない，または実在しない日付（例: 2026-02-30） | 実施日を正しく入力してください．
`exercise` | 空または空白だけ | 種目名を入力してください．
`weight` | 空，数値でない，0未満 | 重量は 0 以上の数値で入力してください．
`reps` | 空，整数でない，1未満 | 回数は 1 以上の整数で入力してください．
`sets` | 空，整数でない，1未満 | セット数は 1 以上の整数で入力してください．
`memo` | 文字列でない値（配列など）が届いた | メモの形式が正しくありません．

ブラウザの画面から操作した場合は，HTML の `required` や `min` などの指定で，送信前にブラウザが止めることが多い．サーバ側のチェックは，空白だけの入力や，画面を使わずに直接送られた値にも対応するためのものである．

### GET /training/edit/:number

- 受け取るもの: URL の番号 `number`
- 処理: `training[number]`を `views/training_edit.ejs` に渡す．
- 正常時: 現在の値が入った編集画面を表示する（200）．
- エラー時: 番号が存在しなければ 404．

### POST /training/update/:number

- 受け取るもの: URL の番号 `number` と，フォームの値（項目と name は POST `/training` と同じ）
- 処理: 先に番号を調べ，次に `readTraining` で値を調べる．正しければ `id` を変えずに `training[number]` を新しい内容に置き換える．
- 正常時: `/training` へリダイレクトする（302）．
- エラー時: 番号が存在しなければ 404．入力が正しくなければ 400 で，更新しない．エラーメッセージは POST `/training` と同じで，「戻る」リンクの先は `/training/edit/:number` になる．

### GET /training/delete/:number

- 受け取るもの: URL の番号 `number`
- 処理: `training.splice(number, 1)` で1件を削除する．
- 正常時: `/training` へリダイレクトする（302）．確認画面はない．
- エラー時: 番号が存在しなければ 404．
