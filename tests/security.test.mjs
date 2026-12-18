import { X509Certificate } from "node:crypto";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { rootCertificates } from "node:tls";
import { mysqlTls, mysqlTransport, trustFile } from "../src/lib/mysql-tls.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { bookTickets } from "../src/lib/booking.mjs";
import { runTransaction } from "../src/lib/transaction.mjs";
import { matchesSession } from "../src/lib/identity.mjs";
import { encodePoster, trailerUrl } from "../src/lib/media.mjs";
import { id, cents, passwordValid, emailAddress } from "../src/lib/validation.mjs";
import { boundedBody } from "../src/lib/request-body.mjs";
import { allowMutation, allowAttempt } from "../src/lib/limits.mjs";

// Sin credenciales ni red. Se ejecuta el SQL de la aplicación sin los bloqueos propios de MySQL.

test("La instalación pública solo incluye los roles y las cuatro tablas del catálogo", () => {
  const sql = file => readFileSync(new URL("../database/" + file, import.meta.url), "utf8");
  const targets = text => [...text.matchAll(/\bINSERT\s+INTO\s+(\w+)/gi)].map(match => match[1]);
  const catalog = sql("mysql.sql").split("INSERT INTO movie")[1];
  assert.ok(catalog);
  for (const schema of ["mysql.sql", "mariadb.sql", "postgresql.sql"]) {
    const text = sql(schema);
    assert.deepEqual(targets(text), ["rol", "movie", "room", "seat", "schedule"]);
    assert.equal(text.split("INSERT INTO movie")[1], catalog);
    assert.doesNotMatch(text, /@|token=|PRIVATE KEY|\$2[aby]\$/i);
  }
  assert.doesNotMatch(catalog, /@|password|token=|PRIVATE KEY|\b(?:bill_detail|schedule_seat|app_user)\b/i);
  const local = new DatabaseSync(":memory:");
  try {
    local.exec(`
      CREATE TABLE movie(movie_id PRIMARY KEY,title,description,duration,release_date,country,age_rating,genre,poster,trailer_url,price,status);
      CREATE TABLE room(room_id PRIMARY KEY, number, capacity);
      CREATE TABLE seat(seat_id PRIMARY KEY,seat_row,seat_number,room_id REFERENCES room);
      CREATE TABLE schedule(movie_id REFERENCES movie,room_id REFERENCES room,date_hour,PRIMARY KEY(movie_id,room_id,date_hour));
    `);
    local.exec("BEGIN; INSERT INTO movie" + catalog);
    assert.ok(local.prepare("SELECT COUNT(*) AS n FROM schedule").get().n > 0);
    assert.equal(local.prepare("SELECT COUNT(*) AS n FROM room r WHERE capacity <> (SELECT COUNT(*) FROM seat s WHERE s.room_id=r.room_id)").get().n, 0);
    for (const { poster } of local.prepare("SELECT poster FROM movie").all()) {
      assert.match(poster, /^[\w ().-]+$/);
      assert.ok(readFileSync(new URL("../public/images/" + poster, import.meta.url)).length > 0);
    }
  } finally {
    local.close();
  }
});

test("Solo el desarrollo local admite TCP sin TLS y fija la dirección de destino", () => {
  for (const host of ["localhost", "127.0.0.1"]) {
    assert.deepEqual(mysqlTransport(host, "development"), {
      host: "127.0.0.1", ssl: false, allowPublicKeyRetrieval: true
    });
  }
  for (const mode of ["production", "test", "", undefined]) {
    assert.throws(() => mysqlTransport("127.0.0.1", mode));
    assert.equal(mysqlTransport("localhost", mode).ssl.verifyIdentity, true);
  }
});

test("Los demás destinos siempre requieren TLS estricto con DNS válido", () => {
  for (const mode of ["development", "production", undefined]) {
    for (const host of ["mysql.example.invalid", "localhost.example.invalid", "LOCALHOST"]) {
      const { ssl, allowPublicKeyRetrieval } = mysqlTransport(host, mode);
      assert.equal(allowPublicKeyRetrieval, undefined);
      assert.equal(ssl.rejectUnauthorized, true);
      assert.equal(ssl.verifyIdentity, true);
      assert.equal(ssl.minVersion, "TLSv1.2");
    }
    for (const host of ["127.0.0.2", "::1", "localhost ", "10.0.0.1", undefined])
      assert.throws(() => mysqlTransport(host, mode));
  }
});

test("TLS usa las raíces de Node sin perfil y exige DNS", () => {
  const options = mysqlTls("mysql.example.invalid", join(tmpdir(), crypto.randomUUID()));
  assert.deepEqual(options, { rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2" });
  for (const host of ["127.0.0.1", "::1", "", "a/b", "..", "a:3306", " x", undefined])
    assert.throws(() => mysqlTls(host));
});

test("La CA se limita al host y una configuración dañada detiene la conexión", t => {
  const home = mkdtempSync(join(tmpdir(), "cine-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const file = trustFile("localhost", home);
  mkdirSync(dirname(file), { recursive: true });
  const ca = rootCertificates.find(pem => {
    const cert = new X509Certificate(pem);
    return cert.ca && Date.parse(cert.validFrom) < Date.now() && Date.parse(cert.validTo) > Date.now();
  });
  writeFileSync(file, ca);
  const options = mysqlTls("LOCALHOST", home);
  assert.equal(new X509Certificate(options.ca).fingerprint256, new X509Certificate(ca).fingerprint256);
  assert.equal(options.rejectUnauthorized, true);
  assert.equal(options.verifyIdentity, true);
  assert.equal(mysqlTls("otro.example", home).ca, undefined);
  writeFileSync(file, "dañado");
  assert.throws(() => mysqlTls("localhost", home));
});

test("MYSQL_SSL_CA admite PEM multilínea y escapado sin relajar TLS ni ocultar errores", t => {
  const home = mkdtempSync(join(tmpdir(), "cine-ca-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const host = "mysql.example.invalid";
  const file = trustFile(host, home);
  mkdirSync(dirname(file), { recursive: true });
  const ca = rootCertificates.map(pem => new X509Certificate(pem)).find(cert =>
    cert.ca && Date.parse(cert.validFrom) < Date.now() && Date.parse(cert.validTo) > Date.now()
  ).toString();
  writeFileSync(file, "perfil inválido");
  for (const pem of [ca, ca.replaceAll("\n", "\\n"), ca.replaceAll("\n", "\\r\\n")]) {
    assert.deepEqual(mysqlTls(host, home, pem), {
      ca, rejectUnauthorized: true, verifyIdentity: true, minVersion: "TLSv1.2"
    });
  }
  writeFileSync(file, ca);
  assert.equal(mysqlTls(host, home, " ").ca, ca);
  for (const value of ["inválido", ca + ca, ca + "datos extra"])
    assert.throws(() => mysqlTls(host, home, value), /MYSQL_SSL_CA/);
  assert.throws(() => mysqlTransport("127.0.0.1", "production", ca));
  assert.equal(mysqlTransport("localhost", "development", "inválido").ssl, false);
});

const db = new DatabaseSync(":memory:");
const start = new Date("2099-01-01T10:00:00Z");
db.function("NOW", () => new Date().toISOString());
db.exec(`
  CREATE TABLE schedule(movie_id, room_id, date_hour);
  CREATE TABLE movie(movie_id, title, status, price);
  CREATE TABLE seat(seat_id, room_id, seat_row, seat_number);
  CREATE TABLE schedule_seat(movie_id, room_id, date_hour, seat_id, status, UNIQUE(movie_id,room_id,date_hour,seat_id));
  CREATE TABLE bill(bill_id INTEGER PRIMARY KEY, ticket_price, quantity, user_id, movie_id, room_id, date_hour, bill_date);
  CREATE TABLE bill_detail(bill_id, seat_id);
  CREATE TABLE user(user_id, name, surnames, email);
  CREATE TABLE room(room_id, number);
  INSERT INTO user VALUES(1,'A','B','a@example.invalid'), (2,'C','D','b@example.invalid');
  INSERT INTO room VALUES(1,1);
  INSERT INTO movie VALUES(1,'Test',1,'7.50');
  INSERT INTO schedule VALUES(1,1,'2099-01-01T10:00:00.000Z');
  INSERT INTO seat VALUES(1,1,'A',1),(2,1,'A',2),(3,2,'A',3),(4,1,'B',1);
  INSERT INTO schedule_seat VALUES(1,1,'2099-01-01T10:00:00.000Z',1,0);
`);
const connection = {
  beginTransaction: () => db.exec("BEGIN"),
  commit: () => db.exec("COMMIT"),
  rollback: () => db.exec("ROLLBACK"),
  release() {}
};
async function execute(conn, sql, args = []) {
  assert.equal(conn, connection);
  if (sql.includes("FROM schedule s")) assert.match(sql, /FOR UPDATE/);
  const statement = db.prepare(sql.replace(/ FOR UPDATE/g,""));
  const values = args.map(v => v instanceof Date ? v.toISOString() : v);
  if (/^\s*SELECT/.test(sql)) return statement.all(...values);
  const result = statement.run(...values);
  return { insertId: result.lastInsertRowid, affectedRows: result.changes };
}
const input = {movieId:"1",roomId:1,dateHour:start,seatIds:[2,1],price:7.5};
const reserve = (params, user=1) => runTransaction(connection,execute,q => bookTickets(q,user,{...input,...params}));
const count = () => db.prepare("SELECT COUNT(*) AS n FROM bill").get().n;

test("Entradas inválidas no crean facturas", async () => {
  for (const change of [{seatIds:[]},{seatIds:[1,"1"]},{seatIds:[3]},{price:1},{roomId:2},{dateHour:new Date(0)},{movieId:{}},{seatIds:[99]}])
    await assert.rejects(reserve(change));
  assert.equal(count(),0);
});
test("Rollback también revierte la ocupación y el primer detalle", async () => {
  await assert.rejects(runTransaction(connection,async (c,sql,args) => {
    if (sql.includes("INSERT INTO bill_detail") && args[1] === 2) throw new Error("Fallo de prueba");
    return execute(c,sql,args);
  },q => bookTickets(q,1,input)), /Fallo de prueba/);
  assert.equal(count(),0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM bill_detail").get().n,0);
  assert.equal(db.prepare("SELECT SUM(status) n FROM schedule_seat").get().n,0);
});
test("Identidad, tarifa y cantidad autoritativas, reintento sin doble venta", async () => {
  await reserve({userId:2, quantity:99});
  const bill = db.prepare("SELECT * FROM bill").get();
  assert.deepEqual([bill.user_id,bill.ticket_price,bill.quantity],[1,"7.50",2]);
  assert.equal(db.prepare("SELECT SUM(status) n FROM schedule_seat").get().n,2);
  await assert.rejects(reserve({},2));
  db.exec("UPDATE schedule_seat SET status=0 WHERE seat_id=1");
  await assert.rejects(reserve({seatIds:[1]},2));
  assert.equal(count(),1);
});
test("Acciones de factura y PDF aíslan dos titulares y deniegan anónimos", async () => {
  await reserve({seatIds:[4]},2);
  let current = 1;
  globalThis.testBills = {
    query: (sql,args) => execute(connection,sql,args),
    transaction: work => runTransaction(connection, (c,sql,args) =>
      sql.includes("information_schema.tables") ? [{n:6}] : execute(c,sql,args),work),
    ensureAdmin: async () => { throw new Error("Sin privilegios"); },
    getAuthenticatedUser: async () => {
      if (!current) throw new Error("Sin sesión");
      return {id:current};
    }
  };
  const hooks = registerHooks({
    resolve(spec, ctx, next) {
      if (spec.startsWith("@/lib/") && spec.endsWith(".mjs")) return next("../src/"+spec.slice(2),{...ctx,parentURL:import.meta.url});
      if (["@/lib/db","@/lib/access"].includes(spec))
        return {shortCircuit:true,url:"data:text/javascript,export const {query,getAuthenticatedUser,ensureAdmin,transaction}=globalThis.testBills"};
      return next(spec,ctx);
    },
    load(url,ctx,next) {
      if (url.endsWith("/actions.jsx")) return {shortCircuit:true,format:"module",source:readFileSync(new URL(url),"utf8")};
      return next(url,ctx);
    }
  });
  try {
    const actions = await import("../src/app/bills/actions.jsx");
    const movies = await import("../src/app/movies/actions.jsx");
    const admin = await import("../src/app/admin/movies/actions.jsx");
    const comments = await import("../src/app/admin/comments/actions.jsx");
    db.exec("INSERT INTO seat VALUES(5,1,'C',1)");
    const order = {...input,seatIds:[5]};
    for (const extra of [{price:0.01},{userId:2},{quantity:2},{cardNumber:"prohibido"},{seatIds:[5,5]}]) {
      assert.equal((await movies.confirmPayment({...order,...extra})).success,false);
    }
    current = null;
    assert.equal((await movies.confirmPayment(order)).success,false);
    current = 1;
    assert.equal(count(),2);
    const seats = await movies.getSeatsWithStatus(1,1,start);
    assert.deepEqual(seats.map(s=>s.status),[1,1,1,0]);
    assert.deepEqual(await movies.getSeatsWithStatus(1,1,new Date(0)),[]);
    for (current of [1,2,null]) {
      assert.equal(await admin.getMovieById(1),null);
      assert.equal((await admin.deleteMovie(1)).success,false);
      assert.equal((await comments.updateCommentStatus(1,1,1)).success,false);
      if (!current) await assert.rejects(movies.getSeatsWithStatus(1,1,start));
      const results = await actions.getBillsByUserId(current===1?2:1);
      assert.deepEqual(results.map(r=>r.bill_id), current?[current]:[]);
      for (const billId of [1,2]) {
        const seats = await actions.getSeatsByBillId(billId);
        assert.equal(seats.length,current===billId?(billId===1?2:1):0);
      }
    }
    current = 1;
    assert.equal((await movies.confirmPayment(order)).success,true);
    current = 2;
    assert.equal((await movies.confirmPayment(order)).success,false);
    assert.equal(count(),3);
  } finally { hooks.deregister(); delete globalThis.testBills; }
});
test("Cambio de rol, baja e identidad incorrecta invalidan la sesión", () => {
  const session = {id:1,email:"a@example.invalid",role:"administrador"};
  assert.ok(matchesSession(session,{...session}));
  for (const user of [null,{...session,role:"cliente"},{...session,id:2},{...session,email:"b@example.invalid"}])
    assert.equal(matchesSession(session,user),false);
});
test("Validación estricta, bytes bcrypt y limitador con caducidad", () => {
  for (const value of [0,-1,true,[],{},1.1,"1a"]) assert.throws(()=>id(value));
  for (const value of [-1,0,"1.003",NaN,{}]) assert.throws(()=>cents(value));
  assert.throws(()=>emailAddress("sin-dominio"));
  assert.ok(passwordValid("ñ".repeat(36)));
  assert.ok(!passwordValid("ñ".repeat(37)));
  for (let i=0;i<10;i++) assert.ok(allowAttempt("login","a",0));
  assert.ok(!allowAttempt("login","a",0));
  assert.ok(allowAttempt("login","a",600000));
});
test("Póster recodificado, formato inválido y dominio ajeno denegados", async () => {
  const png = await sharp({create:{width:10,height:20,channels:3,background:"red"}}).png().toBuffer();
  const output = await encodePoster(new Blob([png]));
  assert.equal((await sharp(output).metadata()).format,"webp");
  await assert.rejects(encodePoster(new Blob(["texto"],{type:"image/png"})));
  assert.throws(()=>trailerUrl("https://example.invalid/watch?v=abcdefghijk"));
  assert.equal(trailerUrl("https://youtu.be/abcdefghijk"),"https://www.youtube.com/embed/abcdefghijk");
});


test("Límites de escritura por cuenta y expiración", () => {
  for (const [kind,limit] of [["reservation",12],["review",10],["poster",12]]) {
    for(let i=0;i<limit;i++) assert.ok(allowMutation(kind,902,0));
    assert.equal(allowMutation(kind,902,1),false);
    assert.ok(allowMutation(kind,903,1));
    assert.ok(allowMutation(kind,902,60000));
  }
});
test("Límite efectivo en peticiones sin longitud declarada",async()=>{
  const stream=new ReadableStream({start(controller){
    controller.enqueue(new Uint8Array(10));
    controller.enqueue(new Uint8Array(11));
    controller.close();
  }});
  await assert.rejects(boundedBody({headers:new Headers(),body:stream},20),RangeError);
  assert.throws(()=>emailAddress("a".repeat(145)+"@b.test"));
  assert.throws(()=>cents("1000.00"));
  assert.equal(cents("999.99"),99999);
});
