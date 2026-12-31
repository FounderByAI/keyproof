import {$,esc,tr,ru,copy,shell,params} from './ui.mjs';
import {check,read,show,reserved,layouts,keys,codes,modes,keyFor,codeFor} from './keyproof.mjs';
import {why} from './why.mjs';
shell('KeyProof','keyproof');
const root=new URL(location.href).searchParams,pick=(name,all,value)=>all.includes(root.get(name))?root.get(name):value;
let os=pick('os',['windows','mac'],'windows'),mode=pick('match',modes,'key'),layout=root.get('layout')||'de',want=read(root.get('s')||'')||read('Ctrl+/'),listening=false;
const text={go:tr('Check','Проверить'),listen:tr('Press it','Нажать самому'),how:tr('How does your code match keys?','Как ваш код узнаёт клавиши?'),
 fixhead:tr('Code that works on most layouts','Код, который работает почти везде'),fixtext:tr('Letters and symbols are matched by character, digits by position. On layouts without Latin letters the position decides. Copy the function or save match.mjs.','Буквы и символы он узнаёт по знаку, цифры по месту клавиши. Если в раскладке нет латиницы, решает место. Скопируйте функцию или сохраните match.mjs.'),
 copy:tr('Copy code','Копировать код'),common:tr('Popular shortcuts','Популярные сочетания'),
 about:tr('Simulated with Unicode CLDR 43. The selected shortcut is included in the page URL.','Модель на данных Unicode CLDR 43. Выбранное сочетание указывается в адресе страницы.')};
for(const [id,value] of Object.entries(text))$(id).textContent=value;
$('prev').setAttribute('aria-label',tr('Previous layout','Предыдущая раскладка'));$('next').setAttribute('aria-label',tr('Next layout','Следующая раскладка'));$('layout').setAttribute('aria-label',tr('Layout','Раскладка'));
const names={'Arabic (101)':'Арабская','Arabic':'Арабская','Canadian Multilingual Standard':'Канадская','Canadian - CSA':'Канадская','Czech':'Чешская','Danish':'Датская','French':'Французская','German':'Немецкая','Greek':'Греческая','Hebrew':'Иврит','Hungarian':'Венгерская','Italian':'Итальянская','Latin American':'Латиноамериканская','Norwegian':'Норвежская','Polish (Programmers)':'Польская','Polish':'Польская','Portuguese':'Португальская','Portuguese (Brazil ABNT)':'Бразильская','Brazilian':'Бразильская','Russian':'Русская','Spanish':'Испанская','Swedish':'Шведская','Swiss German':'Швейцарская','Turkish Q':'Турецкая Q','Turkish':'Турецкая F','US':'США','U.S.':'США','Ukrainian':'Украинская','United Kingdom':'Британская','British':'Британская','United States-Dvorak':'Dvorak','Dvorak':'Dvorak'};
const english={'US':'US','U.S.':'US','United States-Dvorak':'Dvorak','Canadian Multilingual Standard':'Canadian','Canadian - CSA':'Canadian','Arabic (101)':'Arabic','Portuguese (Brazil ABNT)':'Brazilian','Polish (Programmers)':'Polish','British':'United Kingdom','Turkish':'Turkish F'};
const title=n=>ru?names[n]??n:english[n]??n;

// Key positions in key units: id, x, y, width, height
const row=(y,x,list)=>list.map(([id,w=1])=>{const k=[id,x,y,w,1];x+=w;return k});
const run=(p,a,b)=>Array.from({length:b-a+1},(_,i)=>[p+String(a+i).padStart(2,'0')]);
const map=[...row(0,0,[...run('E',0,12),['Backspace',2]]),...row(1,0,[['Tab',1.5],...run('D',1,12)]),['Enter',13.75,1,1.25,2],...row(2,0,[['Caps',1.75],...run('C',1,12)]),
 ...row(3,0,[['ShiftL',1.25],...run('B',0,10),['ShiftR',2.75]]),...row(4,0,[['CtrlL',1.25],['Meta',1.25],['AltL',1.25],['Space',6.25],['AltR',1.25],['MetaR',1.25],['Menu',1.25],['CtrlR',1.25]])];
const W=15.5,H=5.72;
// Brazilian keyboards have one more key before the right Shift. It borrows the picture of its neighbour.
map.push(['B11',12.25,3,1,1]);
$('board').innerHTML=map.map(([id,x,y,w,h])=>{
 const l=(x+.25)/W,from=((id==='B11'?11.25:x)+.25)/W,t=(y+.275)/H,cw=w/W,ch=(h-.05)/H;
 return '<button type="button" tabindex="-1" id="k-'+id+'" class="'+(/^[A-E]\d\d$/.test(id)?'':'mod'+(w>1.4&&id!=='Space'?' long':''))+'" style="left:'+l*100+'%;top:'+t*100+'%;width:'+cw*100+'%;height:'+ch*100+'%;--bs:'+100/cw+'% '+100/ch+'%;--bp:'+from/(1-cw)*100+'% '+t/(1-ch)*100+'%"><i></i><span></span></button>'}).join('');
const key=id=>$('k-'+id);
const fixed=()=>os==='mac'?{Backspace:'delete',Tab:'tab',Caps:'caps',Enter:'↵',ShiftL:'⇧',ShiftR:'⇧ shift',CtrlL:'⌃',Meta:'⌥',AltL:'⌘',Space:'',AltR:'⌘',MetaR:'⌥',Menu:'fn',CtrlR:'⌃'}
 :{Backspace:'Backspace',Tab:'Tab',Caps:'Caps',Enter:'↵',ShiftL:'Shift',ShiftR:'Shift',CtrlL:'Ctrl',Meta:'Win',AltL:'Alt',Space:'',AltR:'AltGr',MetaR:'Win',Menu:'Menu',CtrlR:'Ctrl'};
const clean=s=>(s||'').replace('\t','').replace(/[\u0000-\u001f\u200e\u200f\u00a0\u202f]/g,'');
const current=()=>layouts[os].find(l=>l.id===layout)||layouts[os].find(l=>l.id==='en');
function legends(){
 const l=current(),us=layouts.windows.find(x=>x.id==='en');
 for(const [id,name] of Object.entries(fixed()))key(id).lastChild.innerHTML='<b>'+name+'</b>';
 keys.forEach((id,i)=>{
  if(id==='D13')return;
  // A Mac keeps this key where Windows has C12.
  if(id==='C12'&&!l.base[i])i=keys.indexOf('D13');
  if(id==='B11'){key(id).hidden=!l.base[i];key('ShiftR').classList.toggle('short',!!l.base[i])}
  const base=clean(l.base[i]),shift=clean(l.shift?.[i]),graph=clean(l.altgr?.[i]),letter=base&&base.toUpperCase()===shift&&base!==shift;
  key(id).lastChild.innerHTML=letter?'<b class="big">'+esc(base==='ß'?'ß':base.toUpperCase())+'</b>'+(os==='windows'&&graph?'<u>'+esc(graph)+'</u>':''):(shift?'<s>'+esc(shift)+'</s>':'')+'<b>'+esc(base)+'</b>'+(os==='windows'&&graph?'<u>'+esc(graph)+'</u>':'')
 })
}
const light=(id,state)=>{if(id&&$('k-'+id))key(id).dataset.on=state};
const chordName=w=>show(w,os);
function draw(){
 const spec=[want.mod&&'Ctrl',want.alt&&'Alt',want.shift&&'Shift',want.key].filter(Boolean).join('+');
 const results=Object.fromEntries(modes.map(m=>[m,check(spec,{os,mode:m})])),r=results[mode],l=r.list.find(x=>x.id===current().id);
 layout=l.id;$('layout').value=layout;legends();
 for(const [id] of map)delete key(id).dataset.on;
 // What the person presses, red when the page would not react.
 const state=l.ok?'ok':'bad';
 if(want.mod)light(os==='mac'?'AltL':'CtrlL',state);
 if(want.alt)light(os==='mac'?'Meta':'AltL',state);
 if(want.shift)light('ShiftL',state);
 if(l.shift&&!want.shift)light('ShiftL','warn');
 if(l.graph)light(os==='mac'?'MetaR':'AltR','warn');
 light(l.pos==='D13'?'C12':l.pos,state);if(want.key.length>1)light({enter:'Enter',tab:'Tab',space:'Space',backspace:'Backspace'}[want.key.toLowerCase()],state);
 const kept=reserved(want,os);
 $('gate').dataset.state=kept?'bad':state;
 $('status').innerHTML='<b>'+tr((l.ok?'Works':'Does not work')+' on '+title(l.name)+'.',title(l.name)+' раскладка: '.replace(names[l.name]===title(l.name)&&/ая( [QF])?$/.test(title(l.name))?'':' раскладка','')+(l.ok?'работает.':'не работает.'))+'</b> '+esc(l.ok&&l.how==='same'?'':why(l,want,os,ru)+'.')+(kept?' '+tr('The browser keeps this shortcut for itself.','Это сочетание браузер оставляет себе.'):'');
 const name=chordName(want),broken=r.total-r.ok;
 $('where').textContent=broken?tr(name+' breaks on '+broken+' of '+r.total+' layouts',name+' ломается на '+broken+' из '+r.total+' раскладок'):tr(name+' works on all '+r.total+' layouts',name+' работает на всех раскладках: '+r.total);
 $('list').replaceChildren(...[...r.list].sort((a,b)=>a.ok-b.ok).map(x=>{
  const el=document.createElement('button');el.type='button';el.className=x.ok?'good':'';el.setAttribute('aria-current',x.id===layout);
  el.innerHTML='<b>'+esc(title(x.name))+'</b><span>'+esc(why(x,want,os,ru))+'</span>';
  el.onclick=()=>{layout=x.id;draw();$('gate').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})};return el}));
 const about={key:["event.key · "+JSON.stringify(keyFor(want)),tr('Character with modifier checks, including Shift.','Символ с проверкой модификаторов, включая Shift.')],
  code:["event.code · "+codeFor(want),tr('The place of the key on a US keyboard.','Место клавиши на американской раскладке.')],
  smart:['matches(event)',tr('The function below, a mix of both.','Функция ниже, сочетает оба способа.')]};
 for(const m of modes){
  const el=document.querySelector('#mode [value='+m+']').parentNode,x=results[m];
  el.querySelector('b').innerHTML='<span>'+esc(about[m][0])+'</span><span>'+x.ok+'/'+x.total+'</span>';el.querySelector('small').textContent=about[m][1];meter(el.querySelector('.bar i'),x)
 }
 const best=results.smart;
 const why2=best.list.filter(x=>!x.ok),graph=why2.filter(x=>x.how==='altgr'||x.how==='absent').length,types=why2.filter(x=>x.how==='types').length;
 $('advice').textContent=kept?tr('Pick another key: the page never receives this one.','Выберите другую клавишу: до страницы это нажатие не дойдёт.')
  :best.ok===best.total?tr('The function works on every layout here.','С функцией работает на всех раскладках.')
  :types>graph?tr('Drop Alt: with Ctrl it types characters on '+types+' layouts.','Уберите Alt: вместе с Ctrl он набирает символы на раскладках: '+types+'.')
  :best.total-best.ok>4?tr('No code fixes this fully. Add a second shortcut with a letter.','Кодом это до конца не исправить. Добавьте запасное сочетание с буквой.')
  :tr('Still broken with the function: '+why2.map(x=>title(x.name)).join(', ')+'.','Даже с функцией не работает: '+why2.map(x=>title(x.name)).join(', ')+'.');
 popular();
 params({s:spec,os,layout,match:mode});$('board').dataset.os=os
}
const meter=(el,x)=>{el.style.width=Math.max(3,x.ok/x.total*100)+'%';el.className=x.ok===x.total?'good':x.ok/x.total>.75?'mid':''};
const list=['Ctrl+K','Ctrl+/','Ctrl+B','Ctrl+[','Ctrl+Z','Ctrl+]','Ctrl+S','Ctrl+\\','Ctrl+Enter','Ctrl+`','Ctrl+Shift+P','Ctrl+.','?','Ctrl+,','Ctrl+1','Ctrl+=','Ctrl+Alt+E','Ctrl+Alt+L'];
function popular(){
 $('commontext').textContent=tr('Share of layouts where each one works with the selected matching.','На скольких раскладках каждое работает при выбранном способе.');
 $('top').replaceChildren(...list.map(s=>{
  const r=check(s,{os,mode}),el=document.createElement('button');el.type='button';
  el.innerHTML='<b>'+esc(chordName(r.want))+'</b><span class="bar"><i></i></span><span>'+r.ok+'/'+r.total+'</span>';meter(el.querySelector('i'),r);
  el.onclick=()=>{want=r.want;fill();draw();scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};return el}))
}
const fill=()=>{$('chord').value=chordName(want)};
function layoutList(){$('layout').innerHTML=layouts[os].map(l=>'<option value="'+l.id+'">'+title(l.name)+'</option>').join('')}
$('os').innerHTML='<legend hidden>OS</legend>'+[['windows','Windows'],['mac','macOS']].map(([v,n])=>'<label><input type="radio" name="os" value="'+v+'"'+(v===os?' checked':'')+'><span>'+n+'</span></label>').join('');
$('mode').innerHTML=modes.map(m=>'<label><input type="radio" name="mode" value="'+m+'"'+(m===mode?' checked':'')+'><b></b><small></small><span class="bar"><i></i></span></label>').join('');
$('os').onchange=e=>{os=e.target.value;layoutList();fill();draw()};
$('mode').onchange=e=>{mode=e.target.value;draw()};
$('layout').onchange=e=>{layout=e.target.value;draw()};
for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{const a=layouts[os],i=a.findIndex(l=>l.id===layout);layout=a[(i+d+a.length)%a.length].id;draw()};
$('search').onsubmit=e=>{
 e.preventDefault();
 // ⌘⇧P without plus signs is how a Mac shows shortcuts.
 const typed=$('chord').value.trim().replace(/([⌘⌥⇧⌃])\+?/g,(_,c)=>({'⌘':'Cmd','⌥':'Alt','⇧':'Shift','⌃':'Ctrl'})[c]+'+'),next=read(typed);
 if(!next){$('status').textContent=tr('Type a shortcut like Ctrl+K, Ctrl+Shift+P or ?','Введите сочетание, например Ctrl+K, Ctrl+Shift+P или ?');$('gate').dataset.state='bad';return}
 want=next;fill();$('chord').blur();draw()
};
$('board').onclick=e=>{
 const id=e.target.closest('button')?.id.slice(2);if(!id)return;
 const mod={[os==='mac'?'AltL':'CtrlL']:'mod',[os==='mac'?'AltR':'CtrlR']:'mod',[os==='mac'?'Meta':'AltL']:'alt',ShiftL:'shift',ShiftR:'shift'}[id];
 if(mod)want={...want,[mod]:!want[mod]};
 else if({Enter:1,Tab:1,Space:1,Backspace:1}[id])want={...want,key:id};
 else{const i=keys.indexOf(id);if(i<0)return;const us=layouts.windows.find(x=>x.id==='en');const own=clean(current().base[i]).toLowerCase();
  const next=own&&read(own)?own:us.base[i];if(!next)return;want={...want,key:next}}
 fill();draw()
};
function listen(on){listening=on;$('listen').setAttribute('aria-pressed',on);$('listen').textContent=on?tr('Stop','Остановить'):text.listen;$('heard').hidden=!on;if(on)$('heard').textContent=tr('Press any shortcut on your keyboard. Esc stops.','Нажмите сочетание на своей клавиатуре. Esc останавливает.')}
$('listen').onclick=()=>listen(!listening);
$('chord').addEventListener('focus',()=>listen(false));
addEventListener('blur',()=>listen(false));
addEventListener('keydown',e=>{
 if(!listening)return;
 if(e.key==='Escape'){listen(false);return}
 if(e.key==='Tab'&&!e.ctrlKey&&!e.metaKey)return;
 if(e.isComposing)return;
 e.preventDefault();if(e.repeat||['Control','Shift','Alt','Meta','AltGraph','CapsLock'].includes(e.key))return;
 $('heard').textContent='key “'+e.key+'” · code '+e.code+['ctrlKey','metaKey','altKey','shiftKey'].filter(k=>e[k]).map(k=>' · '+k).join('');
 const i=keys.findIndex(k=>codes[k]===e.code),us=layouts.windows.find(x=>x.id==='en');
 const next=read(e.key.length===1&&/[\x21-\x7e]/.test(e.key)?e.key:us.base[i]||(e.key===' '?'Space':e.key));if(!next)return;
 want={...next,mod:e.ctrlKey||e.metaKey,alt:e.altKey,shift:e.shiftKey&&/^[a-z\d]$|^.{2,}$/.test(next.key)};fill();draw()
});
$('copy').onclick=async()=>{const b=$('copy'),old=b.textContent;await copy($('code').textContent);draw();b.textContent=tr('Copied','Скопировано');setTimeout(()=>{b.textContent=old},1600)};
$('copy').disabled=true;
fetch('./match.mjs').then(r=>{if(!r.ok)throw Error();return r.text()}).then(s=>{
 $('code').textContent=s.trim();$('copy').disabled=false
}).catch(()=>{$('code').textContent=tr('Could not load match.mjs. Reload to try again.','Не удалось загрузить match.mjs. Обновите страницу.')});
layoutList();fill();draw();
