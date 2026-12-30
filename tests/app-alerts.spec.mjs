import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test.use({ serviceWorkers: "block", reducedMotion: "reduce" });
const app = "https://alpineindiaproject.com";
const worker = "https://aip-weather-alerts.alpine-india-project.workers.dev";

test("published app requests push only after confirmation and supports removal", async ({page}) => {
  const calls = [];
  await page.addInitScript(() => {
    const w = globalThis;
    w.subscriptions = 0;
    w.removed = 0;
    const fake = {
      toJSON: () => ({endpoint:"https://example.org/test",keys:{}}),
      unsubscribe: async () => { w.removed++; return true; },
    };
    const reg = {
      active:true, scope:"https://alpineindiaproject.com/app/",
      pushManager:{
        subscribe: async options => {
          if (!options.userVisibleOnly) throw Error("Not visible");
          w.subscriptions++;
          return fake;
        },
        getSubscription: async () => fake,
      },
    };
    Object.defineProperty(navigator, "serviceWorker", {value:{
      register: async () => reg, ready: Promise.resolve(reg), getRegistration: async () => reg,
    }});
    if (!("PushManager" in w)) Object.defineProperty(w, "PushManager", {value:{}});
    if (!("Notification" in w)) Object.defineProperty(w, "Notification", {value:{}});
  });
  await page.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === app && url.pathname.startsWith("/app/"))
      return route.fulfill({path:"." + url.pathname + (url.pathname === "/app/" ? "index.html" : "")});
    if (url.origin !== worker) throw Error("Unexpected connection");
    const data = JSON.parse(req.postData() || "{}");
    calls.push([url.pathname,data.id,data.rules?.morning]);
    const headers = {"Access-Control-Allow-Origin":app};
    if (url.pathname === "/key") return route.fulfill({headers,body:"B"+"a".repeat(86)});
    if (url.pathname === "/save") return route.fulfill({headers,body:String(Date.now()+86400000)});
    return route.fulfill({status:204,headers});
  });
  const tap = name => page.getByRole("button",{name,exact:true}).click();
  await page.goto(app + "/app/#weather=auli");
  await expect(page.getByRole("button",{name:"Load Auli forecast"})).toBeVisible();
  await tap("Weather alerts & refresh");
  await tap("Morning report · IST 07:00");
  expect(calls).toEqual([]);
  await tap("Set up phone alerts");
  await expect(page.getByRole("button",{name:"Confirm phone alerts"})).toBeVisible();
  expect(await page.evaluate(()=>globalThis.subscriptions)).toEqual(0);
  await tap("Confirm phone alerts");
  await expect(page.getByText("Phone settings saved.")).toBeVisible();
  expect(await page.evaluate(()=>globalThis.subscriptions)).toEqual(1);
  expect(calls).toEqual([["/key",undefined,undefined],["/save","auli",7]]);
  await tap("Morning report · IST 08:00");
  await expect(page.getByText(/Changes apply in the app only/)).toBeVisible();
  await tap("Update phone alerts");
  await tap("Confirm phone alerts");
  await expect(page.getByText("Phone settings saved.")).toBeVisible();
  expect(calls.at(-1)).toEqual(["/save","auli",8]);
  await tap("Remove phone alerts");
  await expect(page.getByText("Phone alerts removed.")).toBeVisible();
  expect(calls.at(-1)[0]).toBe("/remove");
  expect(await page.evaluate(()=>globalThis.removed)).toEqual(1);
});

test("service worker hides stale values and opens only the fixed resort link",async()=>{
  const messages=[], links=[], handlers={};
  const self={
    location:{origin:app},
    addEventListener:(name,fn)=>{handlers[name]=fn;},
    registration:{showNotification:async(title,options)=>messages.push([title,options])},
    clients:{openWindow:async url=>links.push(url)},
  };
  runInNewContext(readFileSync("app/worker.js","utf8"),{self,URL});
  const send = (id,expires) => handlers.push({data:{json:()=>({id,title:"Model",body:"Test forecast",expires})},
    waitUntil:promise=>promise});
  await send("auli",Date.now()+5000);
  await send("auli",Date.now()-5000);
  await send("https://example.org",Date.now()+5000);
  expect(messages.length).toBe(2);
  expect(messages[0][1].body).toBe("Test forecast");
  expect(messages[1][1].body).toContain("expired");
  for(const data of ["auli","https://example.org"]) handlers.notificationclick({
    notification:{close:()=>{},data}, waitUntil:promise=>promise,
  });
  expect(links).toEqual(["/app/#weather=auli"]);
});
