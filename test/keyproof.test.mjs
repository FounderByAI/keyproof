import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {check,read,reserved,show,layouts,keys,codes,modes} from '../keyproof.mjs';
import {matches,parse} from '../match.mjs';
import {why} from '../why.mjs';
const one=(text,id,os='windows',mode='key')=>check(text,{os,mode}).list.find(l=>l.id===id);
const ev=(key,code,mods={})=>({key,code,ctrlKey:false,shiftKey:false,altKey:false,metaKey:false,...mods});
test('US keyboard accepts every shortcut in every mode',()=>{
 for(const os of ['windows','mac'])for(const mode of modes)for(const c of [..."abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./"].concat('?','Enter','F5'))
  assert.ok(one('Ctrl+'+c,'en',os,mode).ok,os+' '+mode+' '+c)
});
test('known facts about layouts',()=>{
 assert.equal(one('Ctrl+/','de').how,'shift');                       // Shift+7
 assert.equal(one('Ctrl+/','de').event.code,'Digit7');
 assert.equal(one('Ctrl+[','de').how,'altgr');                       // AltGr+8
 assert.equal(one('Ctrl+Z','de').event.code,'KeyY');                 // QWERTZ
 assert.equal(one('Ctrl+Z','de').ok,true);assert.equal(one('Ctrl+Z','de','windows','code').ok,false);
 assert.equal(one('Ctrl+Z','fr').event.code,'KeyW');                 // AZERTY
 assert.equal(one('Ctrl+1','fr').event.key,'&');assert.equal(one('Ctrl+1','fr').ok,false);
 assert.equal(one('Ctrl+K','ru').event.key,'л');assert.equal(one('Ctrl+K','ru').ok,false);
 assert.equal(one('Ctrl+K','ru','mac').event.key,'k');               // Cmd types Latin letters
 assert.equal(one('Ctrl+/','pt').event.code,'IntlRo');               // extra key of ABNT2
 assert.equal(one('Ctrl+`','es').how,'dead');
 assert.equal(one('Ctrl+Alt+E','de').types,'€');assert.equal(one('Ctrl+Alt+L','pl').types,'ł')
});
test('the recommended matcher never does worse on letters, digits and common symbols',()=>{
 for(const os of ['windows','mac'])for(const c of [...'abcdefghijklmnopqrstuvwxyz0123456789',"/",'.',',','-','=',';']){
  const [key,,smart]=modes.map(mode=>check('Ctrl+'+c,{os,mode}).ok);assert.ok(smart>=key,os+' '+c)
 }
 // Hebrew and Greek type / ; and ' on the Q and W keys, so these two cannot be told apart from symbols.
 for(const c of 'abcdefghijklmnopqrstuvwxyz0123456789')assert.equal(check('Ctrl+'+c).ok,{q:22,w:23}[c]??24,c)
});
test('matcher keeps shortcuts apart',()=>{
 const ctrl={ctrlKey:true};
 assert.ok(matches(ev('k','KeyK',ctrl),'Ctrl+K',false));assert.ok(matches(ev('k','KeyK',{metaKey:true}),'Ctrl+K',true));
 assert.ok(!matches(ev('k','KeyK',ctrl),'Ctrl+K',true));
 assert.ok(!matches(ev('K','KeyK',{...ctrl,shiftKey:true}),'Ctrl+K',false));
 assert.ok(!matches(ev('y','KeyZ',ctrl),'Ctrl+Z',false));            // German Y must not undo
 assert.ok(matches(ev('я','KeyZ',ctrl),'Ctrl+Z',false));
 assert.ok(!matches(ev('?','Slash',{...ctrl,shiftKey:true}),'Ctrl+/',false));
 assert.ok(!matches(ev('[','Digit8',{ctrlKey:true,altKey:true,getModifierState:m=>m==='AltGraph'}),'Ctrl+Alt+[',false));
 assert.ok(!matches({...ev('k','KeyK',ctrl),isComposing:true},'Ctrl+K',false));
 assert.ok(matches(ev('?','Slash',{shiftKey:true}),'?',false));assert.ok(matches(ev('Enter','Enter',ctrl),'Ctrl+Enter',false))
});
test('one key press never fires two shortcuts of the same modifiers',()=>{
 const all=[..."abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;',./"];
 for(const os of ['windows','mac'])for(const c of all)for(const l of check('Ctrl+'+c,{os,mode:'smart'}).list){
  if(!l.ok)continue;
  const hit=all.filter(x=>matches(l.event,'Ctrl+'+x,os==='mac'));
  // French and Czech digits and symbols share keys, so a digit may meet a symbol there.
  if(!/\d/.test(c)&&!hit.some(x=>/\d/.test(x)))assert.deepEqual(hit,[c],os+' '+l.name)
 }
});
test('reads and shows shortcuts',()=>{
 assert.deepEqual(parse('Ctrl + Shift + p'),{key:'p',mod:true,alt:false,shift:true});assert.equal(parse('Ctrl++').key,'+');
 assert.equal(read('Shift+/').key,'?');for(const bad of ['','Ctrl+','Ctrl+Foo','Ctrl+ы'])assert.equal(read(bad),null,bad);
 assert.equal(show(read('Ctrl+Shift+P'),'mac'),'⇧⌘P');assert.equal(show(read('ctrl+k'),'windows'),'Ctrl+K');
 assert.ok(reserved(read('Ctrl+T'),'windows')&&!reserved(read('Ctrl+K'),'windows'))
});
test('layout data is complete and every result has an explanation',()=>{
 assert.equal(layouts.windows.length,24);assert.equal(layouts.mac.length,23);assert.ok(keys.every(k=>codes[k]));
 for(const os of ['windows','mac'])for(const mode of modes)for(const text of ['Ctrl+/','Ctrl+1','Alt+K','Ctrl+Alt+Q','Ctrl+`','?','Ctrl+Enter'])
  for(const l of check(text,{os,mode}).list)for(const ru of [true,false])assert.ok(!/undefined|“”|«»/.test(why(l,read(text),os,ru)),why(l,read(text),os,ru))
});
test('command line',()=>{
 const run=(...a)=>spawnSync(process.execPath,['cli.mjs',...a],{encoding:'utf8',cwd:new URL('..',import.meta.url)});
 assert.equal(run('Ctrl+.','--match','smart').status,0);
 const r=run('Ctrl+/');assert.equal(r.status,1);assert.match(r.stdout,/works on 8 of 24/);assert.match(r.stdout,/German +“\/” needs Shift/);
 assert.equal(run('nope').status,2);assert.equal(run('Ctrl+K','--os','linux').status,2)
});
test('a typo or extra modifier cannot silently trigger a command',()=>{
 for(const chord of ['Foo+K','Crtl+K','Ctrl+Ctrl+K','+K']){
  assert.equal(read(chord),null);
  assert.equal(matches(ev('k','KeyK'),chord,false),false);
 }
 const both=ev('k','KeyK',{metaKey:true,ctrlKey:true});
 for(const mac of [false,true])assert.equal(matches(both,'Mod+K',mac),false);
});
test('browser names, aliases and Shift punctuation match the copied helper',()=>{
 const ctrl={ctrlKey:true};
 assert.ok(matches(ev(' ','Space',ctrl),'Ctrl+Space',false));
 assert.ok(matches(ev('Escape','Escape',ctrl),'Ctrl+Esc',false));
 assert.ok(matches(ev('?','Slash',{...ctrl,shiftKey:true}),'Ctrl+Shift+/',false));
 assert.equal(check('Ctrl+Esc').list[0].event.key,'Escape');
 assert.equal(check('Ctrl+Space').list[0].event.key,' ');
 assert.equal(read('ctrl+arrowleft').key,'ArrowLeft');
});
test('published totals and replay of the actual suggested matcher agree',()=>{
 for(const [text,plain,smart] of [['Ctrl+/',8,24],['Ctrl+[',7,11]]){
  assert.equal(check(text,{mode:'key'}).ok,plain);
  assert.equal(check(text,{mode:'smart'}).ok,smart);
 }
 for(const os of ['windows','mac'])for(const chord of ['Ctrl+/','Ctrl+[','Ctrl+Space','Ctrl+Esc','Ctrl+Alt+L','Ctrl+K','Ctrl+Shift+/']){
  for(const entry of check(chord,{os}).list)if(entry.event)assert.equal(matches(entry.event,chord,os==='mac'),entry.ok,os+' '+chord+' '+entry.name);
 }
});
