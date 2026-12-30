import { test, expect } from "@playwright/test";
import { instant, sample } from "./fixtures/forecast.mjs";
import AxeBuilder from "@axe-core/playwright";

const button = (page, name) => page.getByRole("button", {name, exact:true});
const tap = (page,name) => button(page,name).click();
const settings = (page) => tap(page,"Weather alerts & refresh");
test.beforeEach(async({page})=>{
  await page.clock.install({time:new Date(instant)});
  await page.route("https://**",route=>route.abort());
});
test("no automatic forecast without opt-in, personal snow alerts, offline history and clearing",async({page,context})=>{
  let count=0;
  await page.route("https://api.open-meteo.com/**",route=>{
    count++;
    const input=sample();
    input.hourly.snowfall[190]=6;
    input.hourly.snowfall[193]=12;
    return route.fulfill({json:input});
  });
  await page.setViewportSize({width:320,height:760});
  await page.goto("/");
  await settings(page);
  await tap(page,"Fresh snow · past 24 h ≥ 5 cm");
  await tap(page,"Forecast snow · next 24 h ≥ 10 cm");
  expect(count).toBe(0);
  await tap(page,"Load Gulmarg forecast");
  await expect(page.getByText("Snow past 24 h 6 cm",{exact:true})).toBeVisible({timeout:8000});
  await expect(page.getByText("Snow next 24 h 12 cm",{exact:true})).toBeVisible();
  await tap(page,"Upper lift alerts");
  await expect(page.getByText(/Load a current forecast for this height/)).toBeVisible();
  await tap(page,"Resort alerts");
  const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  expect(axe.violations.map(v=>v.id)).toEqual([]);
  await page.getByRole("tab",{name:"Resorts"}).click();
  await expect(page.getByText("Preview ready offline")).toBeVisible();
  await context.setOffline(true);
  await page.clock.fastForward(21*60000);
  await page.reload();
  await expect(page.getByText(/Forecast expired/)).toBeVisible();
  await expect(page.getByText("Snow past 24 h 6 cm",{exact:true})).toHaveCount(0);
  await tap(page,"View old forecast");
  await expect(page.getByText(/Outdated · Saved/)).toBeVisible();
  await expect(page.getByText(/Depth 82 cm/)).toBeVisible();
  await page.getByRole("tab",{name:"Map",exact:true}).click();
  await expect(page.getByText(/New snow · Next/)).toHaveCount(0);
  await page.getByRole("tab",{name:"Resorts"}).click();
  await tap(page,"Clear local data");
  await tap(page,"Confirm clear");
  await page.reload();
  await expect(button(page,"Load Gulmarg forecast")).toBeDisabled();
  await expect(page.getByText(/Forecast expired|Model alerts/)).toHaveCount(0);
  expect(count).toBe(1);
});

test("auto-refresh resumes, only for the selected resort, and stops when disabled",async({page})=>{
  let count=0;
  await page.route("https://api.open-meteo.com/**",route=>{
    count++;
    return route.fulfill({json:sample()});
  });
  await page.goto("/");
  await settings(page);
  await tap(page,"Turn on auto-refresh");
  await expect(button(page,"Refresh forecast")).toBeVisible();
  await page.reload();
  await expect(button(page,"Refresh forecast")).toBeVisible();
  expect(count).toBe(1);
  await page.clock.fastForward(21*60000);
  await expect.poll(()=>count).toBe(2);
  await expect(button(page,"Refresh forecast")).toBeVisible();
  await settings(page);
  await tap(page,"Auto-refresh on · Turn off");
  await page.clock.fastForward(31*60000);
  await expect(page.getByText(/Forecast expired/)).toBeVisible();
  expect(count).toBe(2);
});

test("pull down refreshes only from the top and ignores horizontal swipes",async({page})=>{
  let count=0;
  await page.route("https://api.open-meteo.com/**",route=>{
    count++;
    return route.fulfill({json:sample()});
  });
  await page.goto("/");
  await expect(button(page,"Load Gulmarg forecast")).toBeVisible();
  const swipe = (dx,dy,scroll) => page.locator("#forecast-scroll").evaluate((el,[x,y,top])=>{
    el.scrollTop=top;
    for(const type of ["touchstart","touchmove","touchend"]) {
      const t=new Touch({identifier:1,target:el,clientX:type==="touchstart"?10:10+x,clientY:type==="touchstart"?10:10+y});
      el.dispatchEvent(new TouchEvent(type,{touches:type==="touchend"?[]:[t],cancelable:true,bubbles:true}));
    }
  },[dx,dy,scroll]);
  await swipe(100,80,0);
  await swipe(0,100,90);
  await swipe(0,20,0);
  expect(count).toBe(0);
  await swipe(0,100,0);
  await expect(button(page,"Refresh forecast")).toBeVisible();
  expect(count).toBe(1);
  await page.clock.fastForward(10000);
  await swipe(0,100,0);
  await expect.poll(()=>count).toBe(2);
});
