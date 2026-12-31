// Simulates a shortcut on real keyboard layouts and tells where it breaks.
import {keys,layouts} from './data/layouts.mjs';
import {matches,parse} from './match.mjs';
export {keys,layouts,matches,parse};
const row=(iso,codes)=>codes.map((c,i)=>[iso+String(i+(iso==='E'||iso==='B'?0:1)).padStart(2,'0'),c]);
// Physical position (ISO 9995) → KeyboardEvent.code
export const codes=Object.fromEntries([
 ...row('E',['Backquote','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal']),
 ...row('D',[...'QWERTYUIOP'].map(c=>'Key'+c).concat('BracketLeft','BracketRight','Backslash')),
 ...row('C',[...'ASDFGHJKL'].map(c=>'Key'+c).concat('Semicolon','Quote','Backslash')),
 ...row('B',['IntlBackslash',...[...'ZXCVBNM'].map(c=>'Key'+c),'Comma','Period','Slash','IntlRo'])]);
const us=layouts.windows.find(l=>l.id==='en');
const position=c=>{for(const layer of ['base','shift']){const i=us[layer].findIndex((x,j)=>x===c&&keys[j]!=='B00');if(i>=0)return i}return -1};
const plain=s=>s?.replace('\t','')||'';
export const modes=['key','code','smart'];
export const named=/^(Enter|Escape|Esc|Tab|Space|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Arrow(Up|Down|Left|Right)|F([1-9]|1\d|2[0-4]))$/i;
const lines=(l,mac,mod)=>mac&&mod&&l.cmd?l.base.map((c,i)=>l.cmd[i]||c):l.base;
/** What a person with this layout presses for the shortcut, and the event the page gets. */
export function press(l,os,want){
 const mac=os==='mac',c=want.key,base=lines(l,mac,want.mod);
 const event=(i,{shift=want.shift,graph=false,key}={})=>{
  const latin=mac&&want.mod&&/^[a-z]$/i.test(l.cmd?.[i]||'')&&l.cmd[i];
  const raw=key??(shift?latin?latin.toUpperCase():l.shift[i]:base[i])??'';
  return {pos:keys[i],shift,graph,event:{key:raw[0]==='\t'?'Dead':raw,code:codes[keys[i]],ctrlKey:!mac&&want.mod,metaKey:mac&&want.mod,shiftKey:shift,altKey:want.alt||graph&&mac,getModifierState:m=>m==='AltGraph'&&graph&&!mac}}};
 if(c.length>1)return {how:'named',event:{key:c==='Space'?' ':c,code:c,ctrlKey:!mac&&want.mod,metaKey:mac&&want.mod,shiftKey:want.shift,altKey:want.alt}};
 const is=(list,ch=c)=>list?.findIndex(x=>plain(x).toLowerCase()===ch)??-1;
 const latin=l.base.some(x=>/^[a-z]$/.test(x));
 let i=is(base),how='same';
 // Digits are printed on the top row everywhere, even where they need Shift.
 if(/^\d$/.test(c)){i=keys.indexOf('E'+(c==='0'?'10':c.padStart(2,'0')));if(is([base[i]])<0)how='digit'}
 // Keycaps of Cyrillic, Greek, Hebrew and Arabic keyboards also show the Latin letter.
 else if(i<0&&!latin&&(/[a-z]/.test(c)||is(l.shift)<0)){
  i=position(c);how='script';
  if(us.base[i]!==c)return {how,...event(i,{shift:true})}
 }
 if(i<0){
  const s=is(l.shift);
  if(s>=0)return want.alt&&(mac||l.altgr?.[s])?{how:'types',types:plain(l.altgr?.[s]),...event(s,{shift:true,key:l.altgr?.[s]})}:{how:'shift',...event(s,{shift:true})};
  const g=is(l.altgr);
  return g>=0?{how:'altgr',...event(g,{shift:false,graph:true,key:l.altgr[g]})}:{how:'absent'}
 }
 // Ctrl+Alt is AltGr on Windows, and Option types symbols on a Mac.
 const typed=want.alt&&!want.shift&&(mac?want.mod&&l.cmdopt||l.altgr:want.mod&&l.altgr)?.[i];
 if(typed&&plain(typed).toLowerCase()!==c)return {how:'types',types:plain(typed),...event(i,{key:typed,graph:!mac})};
 return {how,...event(i)}
}
const dead=p=>p.event?.key==='Dead'&&p.how!=='altgr'?{...p,how:'dead'}:p;
const needsShift=c=>c.length===1&&!/[a-z]/.test(c)&&!us.base.includes(c);
export const keyFor=w=>w.key==='Space'?' ':w.key;
export const codeFor=w=>w.key.length>1?w.key:codes[keys[position(w.key)]];
const test={
 key:(e,w)=>e.key.toLowerCase()===keyFor(w).toLowerCase()&&(e.shiftKey===w.shift||needsShift(w.key))&&!e.getModifierState?.('AltGraph')&&e.altKey===w.alt,
 code:(e,w)=>e.code===codeFor(w)&&e.shiftKey===(w.shift||needsShift(w.key))&&!e.getModifierState?.('AltGraph')&&e.altKey===w.alt
};
/** «Shift+/» means the character that Shift gives on a US keyboard. */
export function read(text){
 const want=parse(text);
 if(!want.key||want.key.length>1&&!named.test(want.key)||want.key.length===1&&position(want.key)<0)return null;
 return want
}
export function check(text,{os='windows',mode='smart'}={}){
 const want=read(text);if(!want)throw Error('Cannot read shortcut: '+text);
 const spec=[want.mod&&'Mod',want.alt&&'Alt',want.shift&&'Shift',want.key].filter(Boolean).join('+');
 const list=layouts[os].map(l=>{
  const p=dead(press(l,os,want));
  let ok=!!p.event&&(mode==='smart'?matches(p.event,spec,os==='mac'):test[mode](p.event,want));
  // On Windows the shortcut would take away a character that people type every day.
  if(p.how==='types'&&os==='windows')ok=false;
  return {id:l.id,name:l.name,ok,...p}});
 return {want,spec,list,ok:list.filter(r=>r.ok).length,total:list.length}
}
// Chrome, Edge and Firefox keep these for themselves, so a page never gets the event.
export const reserved=({key,mod,alt,shift},os)=>mod&&!alt&&(['t','n','w'].includes(key)||os==='mac'&&!shift&&['q','h','m'].includes(key));
export const show=(w,os)=>{
 const key=w.key.length===1?w.key.toUpperCase():w.key;
 return os==='mac'?(w.alt?'⌥':'')+(w.shift?'⇧':'')+(w.mod?'⌘':'')+key:[w.mod&&'Ctrl',w.alt&&'Alt',w.shift&&'Shift',key].filter(Boolean).join('+')};
