"use strict";
const express = require("express");
const app = express();

app.set('view engine', 'ejs');
app.use("/public", express.static(__dirname + "/public"));
// true だと変な形の値が送られたときに一覧がエラーになるので false にした
app.use(express.urlencoded({ extended: false }));

// ---------- トップページ ----------

app.get("/", (req, res) => {
  res.redirect('/public/report_top.html');
});

// ---------- 筋トレ記録システム ----------

let training = [
  { id:1, date:"2026-11-27", exercise:"ベンチプレス", weight:50, reps:10, sets:3, memo:"最後の1回がきつかった" },
  { id:2, date:"2026-11-29", exercise:"スクワット", weight:70, reps:8, sets:3, memo:"" },
  { id:3, date:"2026-12-02", exercise:"デッドリフト", weight:80, reps:5, sets:3, memo:"腰を丸めないように注意" },
  { id:4, date:"2026-12-04", exercise:"懸垂", weight:0, reps:6, sets:3, memo:"自重" },
  { id:5, date:"2026-12-07", exercise:"ベンチプレス", weight:55, reps:8, sets:3, memo:"前回より重量アップ" },
];

// 最後に付けた id（削除しても同じ番号は使わない）
let trainingId = 5;

app.get("/training", (req, res) => {
  res.render('training', { data: training });
});

// Create
app.get("/training/create", (req, res) => {
  res.redirect('/public/training_new.html');
});

// Read
app.get("/training/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = training[ number ];
  if( detail ) {
    res.render('training_detail', { id: number, data: detail });
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/training">一覧に戻る</a>' );
  }
});

// Create
app.post("/training", (req, res) => {
  const date = req.body.date;
  const exercise = req.body.exercise;
  const weight = Number( req.body.weight );
  const reps = Number( req.body.reps );
  const sets = Number( req.body.sets );
  const memo = req.body.memo;
  trainingId += 1;
  training.push( { id: trainingId, date: date, exercise: exercise, weight: weight, reps: reps, sets: sets, memo: memo } );
  res.redirect('/training');
});

// Edit
app.get("/training/edit/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = training[ number ];
  if( detail ) {
    res.render('training_edit', { id: number, data: detail });
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/training">一覧に戻る</a>' );
  }
});

// Update
app.post("/training/update/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = training[ number ];
  if( detail ) {
    training[ number ].date = req.body.date;
    training[ number ].exercise = req.body.exercise;
    training[ number ].weight = Number( req.body.weight );
    training[ number ].reps = Number( req.body.reps );
    training[ number ].sets = Number( req.body.sets );
    training[ number ].memo = req.body.memo;
    res.redirect('/training');
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/training">一覧に戻る</a>' );
  }
});

// Delete
app.get("/training/delete/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = training[ number ];
  if( detail ) {
    training.splice( number, 1 );
    res.redirect('/training');
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/training">一覧に戻る</a>' );
  }
});

// ---------- トレーニング種目図鑑システム ----------

let exercise = [
  { id:1, name:"ベンチプレス", part:"胸", equipment:"バーベル", level:2, point:"肩甲骨を寄せて胸を張り，バーを胸の位置まで下ろす．" },
  { id:2, name:"スクワット", part:"脚", equipment:"バーベル", level:3, point:"背中を丸めず，太ももが床と平行になるまでしゃがむ．膝はつま先と同じ向きにする．" },
  { id:3, name:"懸垂", part:"背中", equipment:"自重", level:3, point:"肩をすくめず，胸をバーに近づけるように体を引き上げる．" },
  { id:4, name:"サイドレイズ", part:"肩", equipment:"ダンベル", level:1, point:"反動を使わず，肘を軽く曲げて肩の高さまで上げる．" },
  { id:5, name:"アームカール", part:"腕", equipment:"ダンベル", level:1, point:"肘の位置を固定して，ゆっくり下ろす．" },
  { id:6, name:"クランチ", part:"腹", equipment:"自重", level:1, point:"腰を床につけたまま，へそをのぞきこむように上体を丸める．" },
];

// 最後に付けた id（削除しても同じ番号は使わない）
let exerciseId = 6;

app.get("/exercise", (req, res) => {
  res.render('exercise', { data: exercise });
});

// Create
app.get("/exercise/create", (req, res) => {
  res.redirect('/public/exercise_new.html');
});

// Read
app.get("/exercise/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = exercise[ number ];
  if( detail ) {
    res.render('exercise_detail', { id: number, data: detail });
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/exercise">一覧に戻る</a>' );
  }
});

// Create
app.post("/exercise", (req, res) => {
  const name = req.body.name;
  const part = req.body.part;
  const equipment = req.body.equipment;
  const level = Number( req.body.level );
  const point = req.body.point;
  exerciseId += 1;
  exercise.push( { id: exerciseId, name: name, part: part, equipment: equipment, level: level, point: point } );
  res.redirect('/exercise');
});

// Edit
app.get("/exercise/edit/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = exercise[ number ];
  if( detail ) {
    res.render('exercise_edit', { id: number, data: detail });
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/exercise">一覧に戻る</a>' );
  }
});

// Update
app.post("/exercise/update/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = exercise[ number ];
  if( detail ) {
    exercise[ number ].name = req.body.name;
    exercise[ number ].part = req.body.part;
    exercise[ number ].equipment = req.body.equipment;
    exercise[ number ].level = Number( req.body.level );
    exercise[ number ].point = req.body.point;
    res.redirect('/exercise');
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/exercise">一覧に戻る</a>' );
  }
});

// Delete
app.get("/exercise/delete/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = exercise[ number ];
  if( detail ) {
    exercise.splice( number, 1 );
    res.redirect('/exercise');
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/exercise">一覧に戻る</a>' );
  }
});

// ---------- プロテイン比較システム ----------

// 商品名・メーカー名・数値はすべて架空のもの
let protein = [
  { id:1, name:"マッスルホエイ", maker:"サンプル製菓", type:"ホエイ", price:3980, weight:1000, protein:21, flavor:"ココア" },
  { id:2, name:"ベーシックホエイ", maker:"架空フーズ", type:"ホエイ", price:2980, weight:700, protein:20, flavor:"バニラ" },
  { id:3, name:"大豆のちから", maker:"みどり食品工房", type:"ソイ", price:2480, weight:800, protein:15, flavor:"抹茶" },
  { id:4, name:"ナイトカゼイン", maker:"架空フーズ", type:"カゼイン", price:4500, weight:900, protein:23, flavor:"ヨーグルト" },
  { id:5, name:"ソイプレーン", maker:"サンプル製菓", type:"ソイ", price:1980, weight:600, protein:17, flavor:"プレーン" },
];

// 最後に付けた id（削除しても同じ番号は使わない）
let proteinId = 5;

app.get("/protein", (req, res) => {
  res.render('protein', { data: protein });
});

// Create
app.get("/protein/create", (req, res) => {
  res.redirect('/public/protein_new.html');
});

// Read
app.get("/protein/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = protein[ number ];
  if( detail ) {
    res.render('protein_detail', { id: number, data: detail });
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/protein">一覧に戻る</a>' );
  }
});

// Create
app.post("/protein", (req, res) => {
  const name = req.body.name;
  const maker = req.body.maker;
  const type = req.body.type;
  const price = Number( req.body.price );
  const weight = Number( req.body.weight );
  const gram = Number( req.body.protein );  // 配列 protein と同じ名前は使えない
  const flavor = req.body.flavor;
  proteinId += 1;
  protein.push( { id: proteinId, name: name, maker: maker, type: type, price: price, weight: weight, protein: gram, flavor: flavor } );
  res.redirect('/protein');
});

// Edit
app.get("/protein/edit/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = protein[ number ];
  if( detail ) {
    res.render('protein_edit', { id: number, data: detail });
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/protein">一覧に戻る</a>' );
  }
});

// Update
app.post("/protein/update/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = protein[ number ];
  if( detail ) {
    protein[ number ].name = req.body.name;
    protein[ number ].maker = req.body.maker;
    protein[ number ].type = req.body.type;
    protein[ number ].price = Number( req.body.price );
    protein[ number ].weight = Number( req.body.weight );
    protein[ number ].protein = Number( req.body.protein );
    protein[ number ].flavor = req.body.flavor;
    res.redirect('/protein');
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/protein">一覧に戻る</a>' );
  }
});

// Delete
app.get("/protein/delete/:number", (req, res) => {
  const number = Number( req.params.number );
  const detail = protein[ number ];
  if( detail ) {
    protein.splice( number, 1 );
    res.redirect('/protein');
  }
  else {
    res.status(404).send( '該当するデータがありません．<a href="/protein">一覧に戻る</a>' );
  }
});

app.listen(8080, () => console.log("Report app listening on port 8080!"));
