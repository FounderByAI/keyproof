import {chromium, firefox, webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const name=process.env.BROWSER || 'chromium';
const engine={chromium,firefox,webkit}[name];
console.log('Browser:',name);
const browser=await engine.launch({executablePath:name==='chromium'?process.env.CHROME_PATH:undefined,headless:true});
await mkdir('views',{recursive:true});
try{
 for(const width of [1240,375]){
  const page=await browser.newPage({viewport:{width,height:900},locale:'en-US',colorScheme:width===375?'dark':'light'}),errors=[];
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(['warning','error'].includes(msg.type()))errors.push(msg.text())});
  const text=id=>page.locator('#'+id).innerText(),lit=id=>page.locator('#k-'+id).getAttribute('data-on');
  const shot=async name=>{
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'page overflow');
   await page.screenshot({path:'views/'+engine.name()+'-'+width+'-'+name+'.png'})
  };
  await page.goto('http://127.0.0.1:8147/');assert.equal(await page.title(),'KeyProof');
  assert.match(await text('status'),/Does not work on German/);assert.equal(await lit('E07'),'bad');assert.equal(await lit('ShiftL'),'warn');
  await shot('home');
  await page.locator('#mode [value=smart]').check({force:true});assert.match(await text('where'),/works on all 24/);assert.equal(await lit('E07'),'ok');
  await page.locator('#layout').selectOption('ru');
  await page.locator('#chord').fill('ctrl+shift+p');await page.locator('#go').click();assert.match(await text('where'),/works on all 24/);
  await page.locator('#chord').fill('ctrl+nope');await page.locator('#go').click();assert.match(await text('status'),/Type a shortcut/);
  await page.locator('#chord').fill('Crtl+K');await page.locator('#go').click();assert.match(await text('status'),/Type a shortcut/);
  await page.locator('#k-C08').click();assert.equal(await page.locator('#chord').inputValue(),'Ctrl+Shift+K');
  await page.locator('#listen').click();await page.keyboard.press('Control+j');assert.equal(await page.locator('#chord').inputValue(),'Ctrl+J');assert.match(await text('heard'),/key “j” · code KeyJ · ctrlKey/);await page.keyboard.press('Escape');
  await page.locator('#os [value=mac]').check({force:true});assert.equal(await page.locator('#chord').inputValue(),'⌘J');
  await page.locator('#go').click();assert.match(await text('where'),/⌘J works on all 23/);
  assert.match(await text('code'),/export function matches/);assert.match(page.url(),/os=mac/);
  await page.reload();assert.match(await text('where'),/⌘J/);
  await page.locator('#lang').click();await page.locator('html[lang=ru]').waitFor();await shot('ru');
  assert.deepEqual(errors,[]);console.log(width+'px: OK');await page.close()
 }
}finally{await browser.close()}
