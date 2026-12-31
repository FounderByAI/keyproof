// The part to copy into an app. Works in any browser, no dependencies.
// matches(event, 'Mod+/') is true when the user pressed that shortcut on their own layout.
const shifted={'?':'/','>':'.','<':',',':':';',
 '"':"'",'{':'[','}':']','|':'\\','_':'-','+':'=','~':'`',
 '!':'1','@':'2','#':'3','$':'4','%':'5','^':'6','&':'7','*':'8','(':'9',')':'0'};
const codes={'`':'Backquote','-':'Minus','=':'Equal','[':'BracketLeft',']':'BracketRight','\\':'Backslash',
 ';':'Semicolon',"'":'Quote',',':'Comma','.':'Period','/':'Slash'};
const namedKeys=['Enter','Escape','Tab','Space','Backspace','Delete','Insert','Home','End','PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const modifiers={mod:['mod','ctrl','cmd','control','command','⌘','⌃'],alt:['alt','option','opt','⌥'],shift:['shift','⇧']};
export function parse(text){
 const parts=text.trim().split(/\s*\+\s*(?=.)/),last=parts.pop().toLowerCase();
 const key=last==='esc'?'Escape':/^f(?:[1-9]|1\d|2[0-4])$/.test(last)?last.toUpperCase():
  namedKeys.find(s=>s.toLowerCase()===last)??(/^[!-~]$/.test(last)?last:'');
 const out={key,mod:false,alt:false,shift:false};
 for(const part of parts){
  const field=Object.keys(modifiers).find(k=>modifiers[k].includes(part.toLowerCase()));
  if(!field||out[field])return {...out,key:''};
  out[field]=true
 }
 if(out.shift && key.length===1 && !/[a-z0-9]/.test(key)){
  const up=Object.keys(shifted).find(c=>shifted[c]===key);
  if(up){out.key=up;out.shift=false}
 }
 return out
}
export function matches(e,text,mac=/Mac|iPhone|iPad/.test(globalThis.navigator?.platform)){
 const want=parse(text),letter=/^[a-z]$/.test(want.key),digit=/^\d$/.test(want.key);
 if(!want.key||e.repeat||e.isComposing||(mac?e.ctrlKey:e.metaKey)||(mac?e.metaKey:e.ctrlKey)!==want.mod||e.altKey!==want.alt)return false;
 // AltGr types a character. It is not a shortcut, even though Windows reports it as Ctrl+Alt.
 if(e.getModifierState?.('AltGraph'))return false;
 // / or ? may need Shift on one keyboard and not on another, so Shift counts only for the rest.
 if((letter||digit||want.key.length>1||want.shift)&&e.shiftKey!==want.shift)return false;
 const low=shifted[want.key]??want.key;
 const code=letter?'Key'+low.toUpperCase():/^\d$/.test(low)?'Digit'+low:codes[low];
 const key=e.key===' '?'space':e.key.toLowerCase();
 // Digits need Shift on French and Czech keyboards, so they go by position.
 // Letters and symbols go by character, and by position when the layout has no Latin one there.
 return key===want.key.toLowerCase()||e.code===code&&(digit||!/^[\x20-\x7e]$/.test(key)&&(letter||e.shiftKey===(low!==want.key)))
}
