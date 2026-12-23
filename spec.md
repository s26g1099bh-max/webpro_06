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

このほか，作業のタスクリストは [tasks.md](tasks.md)，実装前の設計メモは [report_design.md](report_design.md) にある．設計メモと違うところは，仕様書のほうが今の実装に合っている．

開発者向けの3つの仕様書は，次の同じ構成にしている．

1. 概要
2. HTTP メソッドとリソース名一覧
3. データ構造（項目名・型・説明・入力条件・例）
4. ページ遷移（ページ遷移図，遷移の方法，追加・編集・削除の後の表示，ページの構成）
5. リソース名ごとの機能の詳細（受け取るもの，処理，正常時の表示，エラー時）

## 2. システムの概要

一覧表示をもとにした3つの Web アプリを，1つのサーバプログラム `report.js` で動かす．
最近筋トレにハマっているので，題材は3つとも筋トレに関係するものにした．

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
- 詳細・編集・更新・削除は，`:number` を `Number()` で数値にして配列から取り出し，データがあるかを `if` で調べる．

### エラーの扱い

状況 | ステータス | 画面の表示
-|-|-
存在しない番号で詳細・編集・更新・削除を要求した | 404 | 「該当するデータがありません．」と「一覧に戻る」リンク

この応答は `report.js` の `res.send` で送る．`report.js` で定義していないリソース名には，Express の標準の 404 が返る．

入力の内容はブラウザ（HTML の `required` と `type`）だけで調べ，サーバ側では調べない．
フォームの値を受け取る `express.urlencoded` は `extended: false` にしている．`true` だと `exercise[toString]=1` のような形で送られたときにオブジェクトに変換され，一覧画面がエラーになるためである．

### 改良するときの注意

- 項目を増やすときは，そのシステムの初期データ，追加と更新の処理，一覧・詳細・編集の EJS，新規登録の HTML を直す．
- 部位・器具・種類の候補は，新規登録の HTML と編集の EJS の項目名に書いている．変えるときは両方を直す．
- 初期データの件数を変えたら，`trainingId` などの初期値も合わせる．
- 画面に値を出すときは EJS の `<%= %>` を使う．HTML の記号がエスケープされるので，入力された文字がタグとして実行されない．

## 4. 授業で説明していない技術

授業で扱った技術だけで作ったので，該当するものはない．画面の見た目は，授業で配布された `bbs.css` と同じように CSS のファイルを分けて指定した．
