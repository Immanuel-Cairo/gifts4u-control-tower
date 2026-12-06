import {test as base,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import jwt from 'jsonwebtoken';
import {createControlTower} from '../src/control-tower.mjs';
import {listen,close} from '../src/http.mjs';

const secret='browser-session-test-only',dhl='dhl-browser-test-only-key-123',printz='printz-browser-test-only-key';
const test=base.extend({tower:async({},use)=>{
  const ct=createControlTower({serviceKey:'webshop-browser-test-only-key',partnerKeys:{dhl,printz},jwtSecret:secret});
  const url=await listen(ct.server);
  try{await use({ct,url});}finally{await close(ct.server);ct.db.close();}
}});
function message(source='printz',orders=['1001'],cause='Printmachine storing'){
  const id=randomUUID();return {eventId:id,source,type:'exception.raised',aggregateType:'exception',aggregateId:id,occurredAt:'2026-12-06T14:00:00Z',data:{exceptionId:id,cause,owner:'Transportplanner',nextAction:'Extra capaciteit regelen',urgency:'high',affectedOrderIds:orders,state:'open'}};
}
async function login(context,url){await context.addCookies([{name:'token',value:jwt.sign({sub:'42',role:'ADMIN'},secret,{expiresIn:'1h'}),url,httpOnly:true}]);}
async function send(request,url,event){return request.post(url+'/control-tower/partner-events',{headers:{authorization:`Bearer ${event.source==='dhl'?dhl:printz}`},data:event});}
function seed(ct){ct.db.prepare('INSERT INTO order_views VALUES (?,?)').run('1001',JSON.stringify({orderId:'1001',status:'Printing',source:'printz',occurredAt:'2026-12-05T13:00:00Z',receivedAt:'2026-12-05T13:01:00Z',data:{customerType:'B2C',lines:[{sku:'MOK-01',quantity:1}],promisedDeliveryDate:'2026-12-24'},eta:null,exceptions:[]}));}

test('a real received exception appears separately while order 1001 stays Printing',async({page,context,request,tower})=>{
  seed(tower.ct);const event=message();expect((await send(request,tower.url,event)).status()).toBe(201);
  await login(context,tower.url);await page.goto(tower.url);
  const order=page.getByRole('article',{name:'Order 1001'});
  await expect(order).toContainText('Printing');await expect(order).toContainText('Open uitzondering: Printmachine storing');await expect(order).toContainText('Nog onbekend');
  await expect(order).toContainText('B2C');await expect(order).toContainText('1 × MOK-01');
  await expect(page.getByRole('article',{name:'Uitzondering van Printz'})).toContainText('Extra capaciteit regelen');
  expect((await send(request,tower.url,event)).status()).toBe(200);
  await page.getByText('Bron en tijdstippen',{exact:true}).click();await page.getByRole('button',{name:'Vernieuwen'}).click();
  await expect(page.locator('details')).toHaveAttribute('open','');await expect(page.locator('#exceptions article')).toHaveCount(1);
  await page.screenshot({path:'test-results/control-tower-desktop.png',fullPage:true});
});

test('DHL shortages without individual orders are visible on mobile with a connected chain',async({page,context,request,tower})=>{
  const event=message('dhl',[],'Capaciteitstekort op 2026-12-24: 120 geplande zendingen, 100 plekken, tekort 20.');
  expect((await send(request,tower.url,event)).status()).toBe(201);await login(context,tower.url);
  await page.setViewportSize({width:390,height:844});await page.goto(tower.url);
  await expect(page.getByRole('article',{name:'Uitzondering van DHL'})).toContainText('tekort 20');await expect(page.getByText('Geen afzonderlijke orders gekoppeld')).toBeVisible();
  await expect(page.getByRole('list',{name:'Goederenketen van Hongkong naar de klant'}).locator('li')).toHaveCount(4);await expect(page.locator('.leg')).toHaveCount(3);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/control-tower-mobile.png',fullPage:true});
});

test('expired access clears previously loaded exceptions and partner text cannot execute HTML',async({page,context,request,tower})=>{
  await send(request,tower.url,message('dhl',[],'<img src=x onerror="window.injected=true">'));await login(context,tower.url);await page.goto(tower.url);
  await expect(page.locator('#exceptions')).toContainText('<img src=x');expect(await page.evaluate(()=>window.injected)).toBeUndefined();await expect(page.locator('#exceptions img')).toHaveCount(0);
  await context.clearCookies();await page.getByRole('button',{name:'Vernieuwen'}).click();await expect(page.getByRole('status')).toContainText('geldige beheerderssessie');await expect(page.locator('#exceptions article')).toHaveCount(0);
  await expect(page.locator('.chain')).toBeVisible();
});

test('an outage preserves previously loaded facts with an explicit stale-data message',async({page,context,request,tower})=>{
  await send(request,tower.url,message('dhl',[],'Capaciteitstekort'));await login(context,tower.url);await page.goto(tower.url);await expect(page.locator('#exceptions article')).toHaveCount(1);
  await page.route('**/control-tower/exceptions?state=open',route=>route.fulfill({status:503,body:'{}'}));await page.getByRole('button',{name:'Vernieuwen'}).click();
  await expect(page.getByRole('status')).toContainText('verouderd');await expect(page.locator('#exceptions article')).toHaveCount(1);
});
