// One plain sentence for each result.
const face=c=>c===' '?'space':c;
const typed=l=>l.event?.key==='Dead'?'Dead':face(l.event?.key??'');
export function why(l,want,os,ru=false){
 const t=(en,rus)=>ru?rus:en,key=want.key.toUpperCase(),graph=os==='mac'?'Option':'AltGr';
 if(l.how==='absent')return t('“'+key+'” has no simple key here','Для «'+key+'» нет простой клавиши');
 if(l.how==='altgr')return t('“'+key+'” needs '+graph+', which adds a second modifier','«'+key+'» набирается через '+graph+', это лишний модификатор');
 if(l.how==='types')return os==='mac'&&l.ok?t('Option types “'+l.types+'”, matched by position','Option набирает «'+l.types+'», клавиша найдена по месту')
  :t(graph+' with this key types “'+l.types+'”',graph+' с этой клавишей набирает «'+l.types+'»');
 if(l.how==='dead')return t('A dead key: the page gets “Dead” instead of “'+key+'”','Клавиша ждёт следующую букву: страница получит «Dead» вместо «'+key+'»');
 if(l.how==='shift')return l.ok?t('Typed with Shift','Набирается с Shift'):t('“'+key+'” needs Shift here','«'+key+'» здесь набирается с Shift');
 if(l.how==='digit')return l.ok?t('The key types “'+typed(l)+'”, matched by position','Клавиша набирает «'+typed(l)+'», найдена по месту'):t('The key types “'+typed(l)+'”, the digit needs Shift','Клавиша набирает «'+typed(l)+'», для цифры нужен Shift');
 if(l.how==='script')return l.ok?t('The key types “'+typed(l)+'”, matched by position','Клавиша набирает «'+typed(l)+'», найдена по месту'):t('The key types “'+typed(l)+'”','Клавиша набирает «'+typed(l)+'»');
 return l.ok?t('Works','Работает'):t('“'+key+'” is on another key, '+l.event.code,'«'+key+'» на другой клавише, '+l.event.code)
}
