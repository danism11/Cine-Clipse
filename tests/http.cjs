// Integración local tras npm run build. Aísla MySQL y las claves en este proceso.
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");
const pass = crypto.randomUUID();
const hash = bcrypt.hashSync(pass, 10);
let role = "cliente", inserts = 0, calls = 0;
const database = {
  async execute(sql, params) {
    calls++;
    const account = {user_id:1,id:1,email:"local@example.invalid",role_name:role,role,password:hash};
    if (sql.includes("FROM rol WHERE")) return [[{name:"cliente"}]];
    if (sql.includes("JOIN rol")) return [[account]];
    if (sql.includes("INSERT INTO user")) {
      assert.ok(await bcrypt.compare(pass,params[3]));
      assert.match(sql,/\?, 1\)$/);
      inserts++;
      return [{affectedRows:1}];
    }
    if (sql.includes("FROM user WHERE email=")) return [inserts ? [{user_id:1}] : []];
    if (sql.includes("FROM movie m") && sql.includes("AVG")) return [[{
      movie_id:1, title:"Prueba local",year:2026,poster:"Thunderbolts_.avif",duration:100,genre:"Drama",age_rating:"12"
    }]];
    if (sql.trim().startsWith("SELECT")) return [[]];
    throw new Error("Operación de prueba desconocida");
  },
  async getConnection() { return database; },
  async beginTransaction(){}, async commit(){}, async rollback(){}, release(){}
};
let isolated;
mysql.createPool = options => {
  if (options.ssl.ca !== undefined) assert.ok(options.ssl.ca.includes('BEGIN CERTIFICATE'));
  assert.equal(options.ssl.minVersion, "TLSv1.2");
  assert.equal(options.ssl.rejectUnauthorized,true);
  assert.equal(options.ssl.verifyIdentity,true);
  assert.equal(options.multipleStatements,false);
  return isolated ?? database;
};

async function run(local) {
  if (local) {
    const [[info]] = await local.query("SELECT @@skip_networking AS offline,DATABASE() AS db,@@datadir AS folder");
    assert.ok(info.offline && info.db === "cine_test" && info.folder.includes("cine-audit-test"));
    isolated = local;
  }
  let handler;
  const server = http.createServer((req,res)=>handler(req,res));
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const loopback = "http://127.0.0.1:"+server.address().port;
  // Simula el origen HTTPS externo. El transporte de pruebas solo usa loopback.
  const origin = local ? loopback.replace("http:", "https:") : loopback;
  Object.assign(process.env,{
    NEXTAUTH_URL:origin, NEXTAUTH_SECRET:crypto.randomUUID(), NODE_ENV:"production",
    MYSQL_HOST:"localhost",MYSQL_PORT:"1",MYSQL_DATABASE:"test",MYSQL_USER:"local",MYSQL_PASSWORD:crypto.randomUUID()
  });
  const app = require("next")({dev:false,hostname:"127.0.0.1",port:server.address().port});
  await app.prepare();
  handler = app.getRequestHandler();
  try {
  const jar = new Map();
  async function request(path,data,source=origin) {
    const headers = {origin:source,cookie:[...jar].map(pair=>pair.join("=")).join("; ")};
    let body;
    if (data instanceof URLSearchParams) body = data;
    else if (data) {headers["Content-Type"]="application/json"; body=JSON.stringify(data);}
    const res = await fetch(loopback+path,{method:body?"POST":"GET",headers,body,redirect:"manual"});
    for(const cookie of res.headers.getSetCookie()){
      const [name,value]=cookie.split(";")[0].split("=");
      jar.set(name,value);
      if(name.includes("session-token")) {
        if (local) {
          assert.match(cookie,/; Secure/i);
          assert.ok(name.startsWith("__Secure-"));
        }
        assert.match(cookie,/HttpOnly/i);
        assert.match(cookie,/SameSite=Lax/i);
      }
    }
    const text=await res.text();
    assert.ok(!res.headers.has("access-control-allow-origin"));
    assert.ok(!res.headers.has("access-control-allow-credentials"));
    assert.ok(!text.includes(pass) && !text.includes(hash));
    return {text,status:res.status,headers:res.headers};
  }
  async function denied(path,target) {
    const r=await request(path);
    const location=r.headers.get("location");
    assert.ok(location===target || r.text.includes("NEXT_REDIRECT;replace;"+target+";"),path+" "+r.status+" sin redirección esperada");
  }
  async function login() {
    jar.clear();
    const csrfToken=JSON.parse((await request("/api/auth/csrf")).text).csrfToken;
    const data=new URLSearchParams({csrfToken,email:"local@example.invalid",password:pass,json:"true"});
    await request("/api/auth/callback/credentials",data);
    const session=JSON.parse((await request("/api/auth/session")).text);
    assert.ok(session?.user?.role===role,"Sesión incorrecta");
  }
  const admin=["/admin","/admin/comments","/admin/movies","/admin/movies/create","/admin/movies/edit/1","/admin/schedules","/admin/schedules/create"];
  const customer=["/bills","/movies/1/reserve","/movies/1/reserve/payment"];
  for(const path of [...admin,...customer]) await denied(path,"/login");
  assert.equal(calls,0);
  console.log("10 páginas protegidas antes de consultar datos");
  const home=await request("/");
  assert.ok(home.text.includes("Prueba local") && home.text.includes("premiere"));
  assert.equal(home.headers.get("x-frame-options"),"DENY");
  assert.equal(home.headers.get("x-content-type-options"),"nosniff");
  assert.ok(home.headers.get("content-security-policy"));
  assert.ok(!home.headers.has("x-powered-by"));
  const image=await request("/_next/image?url=%2Fimages%2Forigen-scene.webp&w=640&q=75");
  assert.ok(image.headers.get("content-type")?.startsWith("image/"));
  console.log("Inicio, cabeceras e imagen optimizada");
  assert.ok(home.text.includes('href="/#cartelera"') && home.text.includes('id="cartelera"'));
  const legacy = await request("/movies");
  // Next puede incluir la redirección en el HTML si ya empezó a enviar la página.
  assert.ok(legacy.headers.get("location") === "/#cartelera" ||
    legacy.text.includes("NEXT_REDIRECT;replace;/#cartelera;307;"));
  for (const path of ["/movies/1","/login","/register","/info/contact","/info/privacy-policy","/info/terms-and-conditions"]) {
    assert.equal((await request(path)).status,200);
  }
  for(const path of ["/api/auth/providers","/api/auth/session","/api/auth/csrf"])
    assert.equal((await request(path)).status,200);
  assert.ok(!home.text.includes("<cine>"));
  if (local) assert.ok(home.text.includes("&lt;cine&gt;"));
  assert.equal((await request("/api/register")).status,405);
  const preflight=await fetch(loopback+"/api/register",{method:"OPTIONS",headers:{
    Origin:"https://example.invalid","Access-Control-Request-Method":"POST"
  }});
  assert.ok(!preflight.headers.has("access-control-allow-origin"));
  assert.ok(!preflight.headers.has("access-control-allow-credentials"));
  assert.equal((await fetch(loopback+"/api/register",{method:"POST"})).status,403);
  const missingCsrf=await request("/api/auth/callback/credentials",new URLSearchParams({json:"true"}));
  assert.ok(!JSON.parse((await request("/api/auth/session")).text).user);
  assert.ok(missingCsrf.status < 500);
  assert.equal((await request("/api/auth/session",{}, "https://example.invalid")).status,403);

  assert.equal((await request("/movies",{},"https://example.invalid")).status,403);
  assert.equal((await request("/api/auth/session",{name:"x".repeat(16500)})).status,413);
  const payload={name:"Local",surnames:"Prueba",email:"local@example.invalid",password:pass,confirmPassword:pass};
  assert.equal((await request("/api/register",payload,"https://example.invalid")).status,403);
  assert.equal((await request("/api/register",{})).status,400);
  assert.equal((await request("/api/register",{...payload,name:"a".repeat(51)})).status,400);
  const first=await request("/api/register",{...payload,rol_id:2});
  assert.equal(first.status,201);
  const second=await request("/api/register",payload);
  assert.equal(first.text,second.text);
  assert.equal(second.status,first.status);
  assert.equal((await request("/api/register",{...payload,name:"a".repeat(8193)})).status,400);
  if (local) {
    const [[row]]=await local.execute("SELECT COUNT(*) AS n,MAX(password) AS hash,MAX(rol_id) AS roleId FROM user WHERE email=?",[payload.email]);
    assert.ok(row.n===1 && row.roleId===1 && await bcrypt.compare(pass,row.hash));
  } else assert.equal(inserts,1);
  assert.equal((await request("/api/register",payload)).status,201);
  assert.equal((await request("/api/register",payload)).status,201);
  assert.equal((await request("/api/register",payload)).status,429);
  console.log("Registro, hash, rol, origen, CORS, CSRF, límites, HTML y respuesta uniforme");
  await login();
  for(const path of admin) await denied(path,"/");
  for(const path of customer) {
    const page=await request(path);
    assert.ok(page.status===200 && !page.text.includes("NEXT_REDIRECT"));
    if (path.endsWith("/payment")) {
      assert.match(page.text,/Pago simulado/);
      assert.doesNotMatch(page.text,/CVV|tarjeta|caducidad|cc-number|cc-exp/i);
      const inputs = page.text.match(/<input\b[^>]*>/g) ?? [];
      assert.ok(inputs.length >= 5 && inputs.every(tag => tag.includes("disabled")));
    }
    assert.match(page.headers.get("cache-control"),/no-store/);
  }
  const before=JSON.parse((await request("/api/auth/session")).text);
  assert.deepEqual(Object.keys(before.user).sort(),["email","id","role"]);
  assert.ok(new Date(before.expires).getTime() <= Date.now()+2401000);
  const csrfToken=JSON.parse((await request("/api/auth/csrf")).text).csrfToken;
  await request("/api/auth/signout",new URLSearchParams({csrfToken,json:"true"}));
  assert.ok(!JSON.parse((await request("/api/auth/session")).text).user);
  role="administrador";
  if(local) await local.execute("UPDATE user SET rol_id=2 WHERE email=?",[payload.email]);
  await login();
  for(const path of admin) {
    const page=await request(path);
    assert.ok(page.status===200 && !page.text.includes("NEXT_REDIRECT"),path);
  }
  role="cliente";
  if(local) await local.execute("UPDATE user SET rol_id=1 WHERE email=?",[payload.email]);
  assert.ok(!JSON.parse((await request("/api/auth/session")).text).user);
  await denied("/admin","/login");
  console.log("NextAuth, cookies, acceso de cliente y administrador, caché y revocación");
  } finally {
    server.close();
    await app.close();
  }
}
module.exports=run;
if(require.main===module) run().then(()=>process.exit(0)).catch(e=>{console.error(e.name,e.stack.split("\n").filter(s=>s.includes("http.cjs")).join("\n"));process.exit(1);});
