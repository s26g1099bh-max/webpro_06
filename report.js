"use strict";
const express = require("express");
const app = express();

app.set('view engine', 'ejs');
app.use("/public", express.static(__dirname + "/public"));
app.use(express.urlencoded({ extended: true }));

// ---------- 3システム共通の関数 ----------

// URL の番号が配列の添字として存在するか調べる．
// array["__proto__"] や array["length"] は undefined にならないので，数字の形かどうかを先に確かめる
function exists( array, number ) {
  return /^(0|[1-9][0-9]*)$/.test( number ) && Number( number ) < array.length;
}

// フォームの値を前後の空白を除いた文字列にする．
// name[]=a のように送ると配列が届くので，文字列でなければ null にする
function toText( value ) {
  return typeof value === "string" ? value.trim() : null;
}

// min 以上の数値かどうか．Number("") は 0 になるので空文字は先に弾く
function isNumber( text, min ) {
  return text !== null && text !== "" && Number.isFinite( Number( text ) ) && Number( text ) >= min;
}

// min 以上の整数かどうか
function isInteger( text, min ) {
  return isNumber( text, min ) && Number.isInteger( Number( text ) );
}

// 次の id．削除後も重複しないように最大値+1 にする
function nextId( array ) {
  return array.reduce( (max, item) => Math.max( max, item.id ), 0 ) + 1;
}

// 存在しない番号のとき
function notFound( res, list ) {
  res.status(404).render('report_error', { message: "該当するデータがありません．", url: list, label: "一覧に戻る" });
}

// 入力が正しくないとき
function badRequest( res, message, url ) {
  res.status(400).render('report_error', { message: message, url: url, label: "戻る" });
}

// ---------- トップページ ----------

app.get("/", (req, res) => {
  res.render('report_top');
});

// ---------- 筋トレ記録システム ----------

let training = [
  { id:1, date:"2026-11-27", exercise:"ベンチプレス", weight:50, reps:10, sets:3, memo:"最後の1回がきつかった" },
  { id:2, date:"2026-11-29", exercise:"スクワット", weight:70, reps:8, sets:3, memo:"" },
  { id:3, date:"2026-12-02", exercise:"デッドリフト", weight:80, reps:5, sets:3, memo:"腰を丸めないように注意" },
  { id:4, date:"2026-12-04", exercise:"懸垂", weight:0, reps:6, sets:3, memo:"自重" },
  { id:5, date:"2026-12-07", exercise:"ベンチプレス", weight:52.5, reps:8, sets:3, memo:"前回より重量アップ" },
];

// フォームの内容を調べ，正しければ data，正しくなければ error を返す
function readTraining( body ) {
  const date = toText( body.date );
  const exercise = toText( body.exercise );
  const weight = toText( body.weight );
  const reps = toText( body.reps );
  const sets = toText( body.sets );
  const memo = toText( body.memo || "" );

  // 2026-02-30 のような日付は Date にすると別の日にずれるので，元の文字列と比べる
  const day = new Date( date );
  if( !/^\d{4}-\d{2}-\d{2}$/.test( date ) || isNaN( day ) || day.toISOString().slice(0, 10) !== date ) {
    return { error: "実施日を正しく入力してください．" };
  }
  if( !exercise ) return { error: "種目名を入力してください．" };
  if( !isNumber( weight, 0 ) ) return { error: "重量は 0 以上の数値で入力してください．" };
  if( !isInteger( reps, 1 ) ) return { error: "回数は 1 以上の整数で入力してください．" };
  if( !isInteger( sets, 1 ) ) return { error: "セット数は 1 以上の整数で入力してください．" };
  if( memo === null ) return { error: "メモの形式が正しくありません．" };

  return { data: { date: date, exercise: exercise, weight: Number( weight ), reps: Number( reps ), sets: Number( sets ), memo: memo } };
}

app.get("/training", (req, res) => {
  res.render('training', { data: training });
});

// Create
app.get("/training/create", (req, res) => {
  res.redirect('/public/training_new.html');
});

// Read
app.get("/training/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( training, number ) ) return notFound( res, "/training" );
  res.render('training_detail', { id: number, data: training[number] });
});

// Create
app.post("/training", (req, res) => {
  const result = readTraining( req.body );
  if( result.error ) return badRequest( res, result.error, "/training/create" );
  const newdata = result.data;
  newdata.id = nextId( training );
  training.push( newdata );
  res.redirect('/training');
});

// Edit
app.get("/training/edit/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( training, number ) ) return notFound( res, "/training" );
  res.render('training_edit', { id: number, data: training[number] });
});

// Update
app.post("/training/update/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( training, number ) ) return notFound( res, "/training" );
  const result = readTraining( req.body );
  if( result.error ) return badRequest( res, result.error, "/training/edit/" + number );
  const newdata = result.data;
  newdata.id = training[number].id;
  training[number] = newdata;
  res.redirect('/training');
});

// Delete
app.get("/training/delete/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( training, number ) ) return notFound( res, "/training" );
  training.splice( number, 1 );
  res.redirect('/training');
});

app.listen(8080, () => console.log("Report app listening on port 8080!"));
