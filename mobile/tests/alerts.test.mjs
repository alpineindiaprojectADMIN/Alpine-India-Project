import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import worker, { schema, allowed, deliver, payload } from "../alerts/worker.mjs";
import { evaluate, empty, valid } from "../src/data/alerts.ts";
import { parseWeather } from "../src/data/weather.ts";
import { resorts } from "../src/data/resorts.ts";
import { sample, instant } from "./fixtures/forecast.mjs";

const report = parseWeather(sample(), resorts.gulmarg, instant);
const rules = { ...empty, gust:30, fresh:5, snow:10, cold:-5 };
const token = () => randomBytes(32).toString("hex");
const testKey = () => generateKeyPairSync("ec",{namedCurve:"prime256v1"}).privateKey.export({format:"jwk"});
function subscription() {
  const {x,y} = testKey();
  const key = Buffer.concat([Buffer.of(4),Buffer.from(x,"base64url"),Buffer.from(y,"base64url")]);
  return { endpoint:"https://web.push.apple.com/" + token(),
    keys:{p256dh:key.toString("base64url"),auth:randomBytes(16).toString("base64url")} };
}
function fixture() {
  const db = new DatabaseSync(":memory:");
  schema.forEach(sql => db.exec(sql));
  const env = { VAPID:JSON.stringify(testKey()), DB:{prepare(sql) {
    const query = db.prepare(sql);
    return { bind: (...args) => ({
      run: () => ({meta:query.run(...args)}), first: () => query.get(...args),
      all: () => ({ results: query.all(...args) }),
    })};
  }}};
  const request = (path, data, origin="https://alpineindiaproject.com") => {
    const body = JSON.stringify(data);
    return worker.fetch(new Request("https://example.org/"+path, {method:body?"POST":"GET",body,
      headers:{Origin:origin,"Content-Length":String(body?.length ?? 0)}}),env);
  };
  const post = { id:"gulmarg",rules,subscription:subscription(),secret:token() };
  const rows = () => db.prepare("SELECT * FROM subscribers").all();
  return {env,request,post,rows};
}

test("only fresh and complete model values can meet thresholds, including exact limits", () => {
  assert.equal(report.gust,24);
  assert.equal(report.low,-4);
  assert.equal(valid({...rules, cold:-300}),false);
  assert.equal(valid({...rules, name:"unexpected"}),false);
  assert.deepEqual(evaluate(rules,report,instant).matches,[]);
  const exact = {...report, past:[5], next:10, gust:30, low:-5};
  assert.equal(evaluate(rules,exact,instant).matches.length,4);
  assert.equal(evaluate(rules,exact,report.expires).active,false);
  assert.equal(evaluate(rules,{...exact,next:null},instant).missing.length,1);
  const d=sample();
  d.hourly.wind_gusts_10m[191]=null;
  d.hourly.temperature_2m[191]=null;
  const partial=parseWeather(d,resorts.gulmarg,instant);
  assert.equal(partial.gust,null);
  assert.equal(partial.low,null);
});

test("morning in IST, missing upper height and notification cooldown", () => {
  const now=Date.parse("2026-12-29T07:15:00+05:30");
  const pair={resort:{...report, received:now,expires:now+60000,gust:50}};
  const row={rules:JSON.stringify({...rules,morning:7}),resort:"gulmarg",notified:0,morning:""};
  const first=payload(row,pair,now);
  assert.match(first.message.title,/Morning/);
  assert.equal(first.morning,"2026-12-29");
  assert.equal(payload({...row,...first},pair,now),null);
  assert.equal(payload({...row,rules:JSON.stringify({...rules,upper:true})},pair,now),null);
  assert.equal(payload(row,pair,now+60000),null);
  assert.equal(payload({...row,morning:first.morning,notified:now-21600000},pair,now).notified,now);
});

test("web subscriptions require exact origin, known providers and the same owner for update or removal",async()=>{
  const {request,post,rows}=fixture();
  assert.match(await (await request("key")).text(),/^B[\w-]{86}$/);
  assert.equal((await request("save",post,"https://example.org")).status,403);
  assert.equal((await request("save",{...post,rules:empty})).status,400);
  for(const url of ["https://web.push.apple.com.evil.invalid/path","https://example.org/","https://fcm.googleapis.com/other"])
    assert.equal(allowed(url),false);
  assert.equal((await request("save",post)).status,200);
  assert.equal((await request("save",{...post,secret:token()})).status,409);
  assert.equal((await request("save",{...post,id:"auli"})).status,200);
  assert.equal(rows()[0].resort,"auli");
  await request("remove",{secret:token()});
  assert.equal(rows().length,1);
  await request("remove",{secret:post.secret});
  assert.equal(rows().length,0);
});

test("free pilot cap, expired records and empty scheduler",async()=>{
  const {request,post,rows,env}=fixture();
  for(let i=0;i<21;i++) {
    const r=await request("save",{...post,secret:token(),subscription:subscription()});
    assert.equal(r.status,i===20?409:200);
  }
  await env.DB.prepare("UPDATE subscribers SET expires=?").bind(0).run();
  await worker.scheduled({scheduledTime:Date.now()},env);
  assert.equal(rows().length,0);
});

test("encrypt a simulated notification, suppress repeats and remove expired endpoints",async()=>{
  const {request,post,rows,env}=fixture();
  await request("save",post);
  const now=Date.now();
  const pair={resort:{...report,received:now,expires:now+900000,gust:50}};
  let sent;
  await deliver(rows()[0],pair,env,now,async(url,options)=>{
    sent={url,...options};
    return new Response(null,{status:201});
  });
  assert.equal(sent?.url,post.subscription.endpoint);
  assert.equal(sent.headers.get("Content-Encoding"),"aes128gcm");
  assert.ok(Number(sent.headers.get("TTL"))<=900);
  assert.ok(rows()[0].notified>=now);
  await deliver({...rows()[0],notified:0},pair,env,now,async()=>new Response(null,{status:410}));
  assert.equal(rows().length,0);
});

test("scheduled batch shares one validated forecast and suppresses another check within the same window", async t=>{
  const {env,post,request,rows}=fixture();
  const input=sample();
  input.hourly.wind_gusts_10m.fill(50);
  const time=instant;
  t.mock.method(Date,"now",()=>time);
  for(let i=0;i<2;i++) await request("save",{...post,secret:token(),subscription:subscription()});
  let calls=0, deliveries=0;
  t.mock.method(globalThis,"fetch",async url=>{
    if(new URL(url).hostname==="api.open-meteo.com"){
      calls++;
      return Response.json(input);
    }
    if(!allowed(url)) throw Error("Invalid destination");
    deliveries++;
    return new Response(null,{status:201});
  });
  const scheduledTime=Math.floor(time/360000)*360000;
  await worker.scheduled({scheduledTime},env);
  await worker.scheduled({scheduledTime:scheduledTime+360000},env);
  assert.equal(calls,1);
  assert.equal(deliveries,2);
  assert.ok(rows().every(row=>row.notified===time));
});
