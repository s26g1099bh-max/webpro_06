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

// ---------- トレーニング種目図鑑システム ----------

// 選択肢（新規登録フォーム public/exercise_new.html と同じ内容にする）
const parts = ["胸", "背中", "脚", "肩", "腕", "腹"];
const equipments = ["バーベル", "ダンベル", "マシン", "自重"];
const levels = ["1", "2", "3"];

let exercise = [
  { id:1, name:"ベンチプレス", part:"胸", equipment:"バーベル", level:2, point:"肩甲骨を寄せて胸を張り，バーを胸の位置まで下ろす．" },
  { id:2, name:"スクワット", part:"脚", equipment:"バーベル", level:3, point:"背中を丸めず，太ももが床と平行になるまでしゃがむ．\n膝はつま先と同じ向きにする．" },
  { id:3, name:"懸垂", part:"背中", equipment:"自重", level:3, point:"肩をすくめず，胸をバーに近づけるように体を引き上げる．" },
  { id:4, name:"サイドレイズ", part:"肩", equipment:"ダンベル", level:1, point:"反動を使わず，肘を軽く曲げて肩の高さまで上げる．" },
  { id:5, name:"アームカール", part:"腕", equipment:"ダンベル", level:1, point:"肘の位置を固定して，ゆっくり下ろす．" },
  { id:6, name:"クランチ", part:"腹", equipment:"自重", level:1, point:"腰を床につけたまま，へそをのぞきこむように上体を丸める．" },
];

// フォームの内容を調べ，正しければ data，正しくなければ error を返す
function readExercise( body ) {
  const name = toText( body.name );
  const part = toText( body.part );
  const equipment = toText( body.equipment );
  const level = toText( body.level );
  const point = toText( body.point );

  if( !name ) return { error: "種目名を入力してください．" };
  if( !parts.includes( part ) ) return { error: "部位を選択してください．" };
  if( !equipments.includes( equipment ) ) return { error: "器具を選択してください．" };
  if( !levels.includes( level ) ) return { error: "難易度は 1 から 3 で選択してください．" };
  if( !point ) return { error: "フォームのポイントを入力してください．" };

  return { data: { name: name, part: part, equipment: equipment, level: Number( level ), point: point } };
}

app.get("/exercise", (req, res) => {
  res.render('exercise', { data: exercise });
});

// Create
app.get("/exercise/create", (req, res) => {
  res.redirect('/public/exercise_new.html');
});

// Read
app.get("/exercise/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( exercise, number ) ) return notFound( res, "/exercise" );
  res.render('exercise_detail', { id: number, data: exercise[number] });
});

// Create
app.post("/exercise", (req, res) => {
  const result = readExercise( req.body );
  if( result.error ) return badRequest( res, result.error, "/exercise/create" );
  const newdata = result.data;
  newdata.id = nextId( exercise );
  exercise.push( newdata );
  res.redirect('/exercise');
});

// Edit
app.get("/exercise/edit/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( exercise, number ) ) return notFound( res, "/exercise" );
  res.render('exercise_edit', { id: number, data: exercise[number], parts: parts, equipments: equipments, levels: levels });
});

// Update
app.post("/exercise/update/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( exercise, number ) ) return notFound( res, "/exercise" );
  const result = readExercise( req.body );
  if( result.error ) return badRequest( res, result.error, "/exercise/edit/" + number );
  const newdata = result.data;
  newdata.id = exercise[number].id;
  exercise[number] = newdata;
  res.redirect('/exercise');
});

// Delete
app.get("/exercise/delete/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( exercise, number ) ) return notFound( res, "/exercise" );
  exercise.splice( number, 1 );
  res.redirect('/exercise');
});

// ---------- プロテイン比較システム ----------

// 選択肢（新規登録フォーム public/protein_new.html と同じ内容にする）
const types = ["ホエイ", "ソイ", "カゼイン"];

// 商品名・メーカー名・数値はすべて架空のもの
let protein = [
  { id:1, name:"マッスルホエイ", maker:"サンプル製菓", type:"ホエイ", price:3980, weight:1000, protein:21, flavor:"ココア" },
  { id:2, name:"ベーシックホエイ", maker:"架空フーズ", type:"ホエイ", price:2980, weight:700, protein:20.5, flavor:"バニラ" },
  { id:3, name:"大豆のちから", maker:"みどり食品工房", type:"ソイ", price:2480, weight:800, protein:15, flavor:"抹茶" },
  { id:4, name:"ナイトカゼイン", maker:"架空フーズ", type:"カゼイン", price:4500, weight:900, protein:23, flavor:"ヨーグルト" },
  { id:5, name:"ソイプレーン", maker:"サンプル製菓", type:"ソイ", price:1980, weight:600, protein:16.5, flavor:"プレーン" },
];

// フォームの内容を調べ，正しければ data，正しくなければ error を返す
function readProtein( body ) {
  const name = toText( body.name );
  const maker = toText( body.maker );
  const type = toText( body.type );
  const price = toText( body.price );
  const weight = toText( body.weight );
  const gram = toText( body.protein );
  const flavor = toText( body.flavor );

  if( !name ) return { error: "商品名を入力してください．" };
  if( !maker ) return { error: "メーカー名を入力してください．" };
  if( !types.includes( type ) ) return { error: "種類を選択してください．" };
  if( !isInteger( price, 0 ) ) return { error: "価格は 0 以上の整数で入力してください．" };
  if( !isNumber( weight, 1 ) ) return { error: "内容量は 1 以上の数値で入力してください．" };
  if( !isNumber( gram, 0 ) ) return { error: "たんぱく質量は 0 以上の数値で入力してください．" };
  if( !flavor ) return { error: "味を入力してください．" };

  return { data: { name: name, maker: maker, type: type, price: Number( price ), weight: Number( weight ), protein: Number( gram ), flavor: flavor } };
}

app.get("/protein", (req, res) => {
  res.render('protein', { data: protein });
});

// Create
app.get("/protein/create", (req, res) => {
  res.redirect('/public/protein_new.html');
});

// Read
app.get("/protein/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( protein, number ) ) return notFound( res, "/protein" );
  res.render('protein_detail', { id: number, data: protein[number] });
});

// Create
app.post("/protein", (req, res) => {
  const result = readProtein( req.body );
  if( result.error ) return badRequest( res, result.error, "/protein/create" );
  const newdata = result.data;
  newdata.id = nextId( protein );
  protein.push( newdata );
  res.redirect('/protein');
});

// Edit
app.get("/protein/edit/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( protein, number ) ) return notFound( res, "/protein" );
  res.render('protein_edit', { id: number, data: protein[number], types: types });
});

// Update
app.post("/protein/update/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( protein, number ) ) return notFound( res, "/protein" );
  const result = readProtein( req.body );
  if( result.error ) return badRequest( res, result.error, "/protein/edit/" + number );
  const newdata = result.data;
  newdata.id = protein[number].id;
  protein[number] = newdata;
  res.redirect('/protein');
});

// Delete
app.get("/protein/delete/:number", (req, res) => {
  const number = req.params.number;
  if( !exists( protein, number ) ) return notFound( res, "/protein" );
  protein.splice( number, 1 );
  res.redirect('/protein');
});

app.listen(8080, () => console.log("Report app listening on port 8080!"));
