#!/usr/bin/env node
// npx github:FounderByAI/keyproof "Ctrl+/" "Ctrl+K" [--os windows|mac] [--match key|code|smart]
import {check,modes,read,reserved,show} from './keyproof.mjs';
import {why} from './why.mjs';
const args=process.argv.slice(2),take=(name,all,value)=>{const i=args.indexOf('--'+name);if(i<0)return value;const v=args.splice(i,2)[1];if(!all.includes(v)){console.error('--'+name+' must be one of: '+all.join(', '));process.exit(2)}return v};
const os=take('os',['windows','mac'],'windows'),mode=take('match',modes,'key');
if(!args.length||args.some(a=>a.startsWith('--'))){console.error('Usage: keyproof "Ctrl+/" "Ctrl+K" [--os windows|mac] [--match key|code|smart]');process.exit(2)}
let bad=0;
for(const text of args){
 const want=read(text);if(!want){console.error('Cannot read shortcut: '+text);process.exit(2)}
 const r=check(text,{os,mode});
 console.log(show(want,os)+': works on '+r.ok+' of '+r.total+' layouts'+(reserved(want,os)?', but the browser keeps it for itself':''));
 for(const l of r.list.filter(l=>!l.ok))console.log('  '+l.name.padEnd(32)+why(l,want,os));
 if(r.ok<r.total||reserved(want,os))bad++
}
process.exitCode=bad?1:0
