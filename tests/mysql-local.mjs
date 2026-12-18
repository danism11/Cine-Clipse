import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { AsyncLocalStorage } from "node:async_hooks";
import mysql from "mysql2/promise";
import assert from "node:assert/strict";
import { runTransaction } from "../src/lib/transaction.mjs";
import { bookTickets } from "../src/lib/booking.mjs";

const pipe = process.env.CINE_TEST_PIPE;
const password = process.env.CINE_TEST_PASSWORD;
if (process.platform !== "win32" || !/^CINE_[a-f0-9]{32}$/.test(pipe) || !password) {
  throw new Error("Se requiere la instancia temporal de Windows con canal local exclusivo");
}
const pool = mysql.createPool({
  socketPath: "\\\\.\\pipe\\" + pipe, user: "root", password,
  database: "cine_test", connectionLimit: 4, connectTimeout: 5000
});
async function execute(connection, sql, args = []) {
  const [results] = await connection.execute(sql, args);
  return results;
}
const q = (sql, args) => execute(pool, sql, args);
const transact = async work => runTransaction(await pool.getConnection(), execute, work);

async function suite() {
  const [db] = await q("SELECT @@skip_networking AS isolated, @@socket AS channel, DATABASE() AS db, @@datadir AS folder");
  assert.ok(db.isolated && db.channel === pipe && db.db === "cine_test" && db.folder.includes("cine-audit-test"));
  assert.equal((await q("SELECT COUNT(*) AS n FROM user"))[0].n,0);
  console.log("MySQL local sin TCP, esquema vacío confirmado");
  await q("INSERT INTO rol(rol_id,name,description) VALUES (1,'cliente','prueba'),(2,'administrador','prueba')");
  await q("INSERT INTO user(user_id,name,surnames,email,password,rol_id) VALUES (1,'A','Uno','a@example.invalid',?,1),(2,'B','Dos','b@example.invalid',?,1)",[crypto.randomUUID(),crypto.randomUUID()]);
  await q("INSERT INTO room(room_id,number,capacity) VALUES(1,1,6),(2,2,1)");
  await q("INSERT INTO seat(seat_id,seat_row,seat_number,room_id) VALUES(1,1,1,1),(2,1,2,1),(3,1,3,1),(4,1,4,1),(5,1,5,1),(6,1,6,1),(7,1,1,2)");
  const movie={title:"Prueba local <cine>",description:"Drama de O'Brien <cine> & arte",duration:90,
    release_date:"2026-01-01",country:"España",age_rating:"12",genre:"Drama",
    trailer_url:"https://youtu.be/abcdefghijk",price:"7.50",status:1};
  await q(`INSERT INTO movie(movie_id,title,description,duration,release_date,country,age_rating,genre,trailer_url,price,poster,status)
    VALUES(1,?,?,?,?,?,?,?,?,?,'Thunderbolts_.avif',1)`,Object.values(movie).slice(0,9));
  const when = new Date(2036,0,20,19,0,0);
  await q("INSERT INTO schedule(movie_id,room_id,date_hour) VALUES(1,1,?)",[when]);
  await q("INSERT INTO schedule_seat(movie_id,room_id,date_hour,seat_id,status) VALUES(1,1,?,1,0)",[when]);

  const context = new AsyncLocalStorage();
  const as = (user, fn) => context.run(user,fn);
  const a = {id:1,role:"cliente"}, b = {id:2,role:"cliente"}, admin = {id:3,role:"administrador"};
  globalThis.testServices={
    query:q,transaction:transact,
    getAuthenticatedUser: async () => {
      if (!context.getStore()) throw new Error("Sin sesión");
      return context.getStore();
    },
    ensureAdmin: async () => {
      if (context.getStore()?.role !== "administrador") throw new Error("Acceso denegado");
      return context.getStore();
    }
  };
  const hooks=registerHooks({
    resolve(spec,ctx,next) {
      if (spec.startsWith("@/lib/") && spec.endsWith(".mjs")) return next("../src/"+spec.slice(2),{...ctx,parentURL:import.meta.url});
      if (["@/lib/db","@/lib/access"].includes(spec))
        return {shortCircuit:true,url:"data:text/javascript,export const {query,getAuthenticatedUser,ensureAdmin,transaction}=globalThis.testServices"};
      return next(spec,ctx);
    },
    load(url,ctx,next) {
      if (url.endsWith("/actions.jsx")) return {shortCircuit:true,format:"module",source:readFileSync(new URL(url),"utf8")};
      return next(url,ctx);
    }
  });
  const films=await import("../src/app/movies/actions.jsx");
  const bills=await import("../src/app/bills/actions.jsx");
  const moderation=await import("../src/app/admin/comments/actions.jsx");
  const manage=await import("../src/app/admin/movies/actions.jsx");
  const scheduling=await import("../src/app/admin/schedules/actions.jsx");
  hooks.deregister();
  delete globalThis.testServices;
  assert.equal((await films.getMovieById(1)).description,movie.description);
  assert.equal((await as(a,()=>films.getSchedulesByMovie(1))).length,1);
  assert.equal((await as(a,()=>films.getSeatsWithStatus(1,1,when))).length,6);
  const review={movieId:1,message:movie.description,rating:5,spoiler:false};
  assert.ok((await as(a,()=>films.addComment(review))).success);
  assert.equal((await films.getCommentsByMovieId(1)).length,0);
  assert.ok(!(await as(b,()=>films.deleteCommentById(1,1))).success);
  assert.ok(!(await as(b,()=>moderation.updateCommentStatus(1,1,1))).success);
  assert.ok((await as(admin,()=>moderation.updateCommentStatus(1,1,1))).success);
  assert.equal((await films.getCommentsByMovieId(1))[0].message,review.message);
  assert.ok((await as(admin,()=>moderation.deleteComment(1,1))).success);
  assert.equal(await as(a,()=>manage.getMovieById(1)),null);
  assert.ok(!(await as(a,()=>manage.createMovie(movie,null))).success);
  assert.ok(!(await as(a,()=>manage.deleteMovie(1))).success);
  assert.ok(!(await as(a,()=>manage.updateMovie(1,movie,null))).success);
  assert.ok((await as(admin,()=>manage.updateMovie(1,{...movie,poster:"ignored.png"},null))).success);
  assert.equal((await as(admin,()=>manage.getMovieById(1))).poster,"Thunderbolts_.avif");
  const schedule=()=>scheduling.createSchedule(1,2,"2036-01-21T18:00");
  assert.ok(!(await as(a,schedule)).success);
  const slots=await Promise.all([as(admin,schedule),as(admin,schedule)]);
  assert.equal(slots.filter(r=>r.success).length,1);
  console.log("Lecturas, permisos, moderación, edición y solapamiento de horarios OK");

  const order={movieId:1,roomId:1,dateHour:when,price:"7.50",seatIds:[1]};
  const confirm=(user, change={})=>as(user,()=>films.confirmPayment({...order,...change}));
  for (const change of [{price:"0.01"},{quantity:99},{userId:2},{seatIds:[1,1]},{seatIds:[7]},{roomId:2},{dateHour:new Date(0)}])
    assert.equal((await confirm(a,change)).success,false);
  assert.equal((await confirm(null)).success,false);
  const results=await Promise.all([confirm(a),confirm(b)]);
  assert.equal(results.filter(r=>r.success).length,1);
  const winner=results[0].success?a:b, other=winner===a?b:a;
  assert.equal((await confirm(winner)).success,false);
  const [bill]=await as(winner,()=>bills.getBillsByUserId(other.id));
  assert.ok(bill && bill.quantity===1 && bill.ticket_price==="7.50");
  assert.equal((await as(other,()=>bills.getSeatsByBillId(bill.bill_id))).length,0);
  assert.equal((await as(winner,()=>bills.getSeatsByBillId(bill.bill_id))).length,1);
  assert.equal((await q("SELECT COUNT(*) n FROM bill"))[0].n,1);
  assert.equal((await q("SELECT COUNT(*) n FROM bill_detail"))[0].n,1);
  const separate=await Promise.all([confirm(a,{seatIds:[2]}),confirm(b,{seatIds:[3]})]);
  assert.ok(separate.every(r=>r.success));
  await assert.rejects(transact(async tx=>{
    await bookTickets(tx,1,{...order,seatIds:[4,5]});
    throw new Error("rollback de prueba");
  }),/rollback de prueba/);
  assert.equal((await q("SELECT COUNT(*) n FROM bill"))[0].n,3);
  assert.equal((await q("SELECT COUNT(*) n FROM bill_detail"))[0].n,3);
  assert.equal((await q("SELECT COUNT(*) n FROM schedule_seat WHERE status=1"))[0].n,3);
  console.log("16 acciones ejercitadas. Misma butaca 1/2, distintas 2/2, reintento sin venta, rollback e IDOR OK");
  await (await import("./http.cjs")).default(pool);
}
try { await suite(); }
catch (error) {
  console.error(error.code ?? error.name, error.stack.split("\n").filter(l=>l.includes("mysql-local.mjs")).join("\n"));
  process.exitCode = 1;
} finally { await pool.end(); }
