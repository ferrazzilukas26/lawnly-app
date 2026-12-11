// TZ=Europe/Rome node scratchpad/date-locali.test.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const body=(name)=>{const i=src.indexOf('function '+name+'(');let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'&&--d===0)return src.slice(i,k+1);}};
const ctx=vm.createContext({console,window:{},fromBase:(v)=>v,toBase:(v)=>v});
vm.runInContext(body('_ymd')+'\n'+body('generateFallbackPlan')+'\n'+body('_isoWeek'),ctx);
assert.equal(Intl.DateTimeFormat().resolvedOptions().timeZone,'Europe/Rome','lanciare con TZ=Europe/Rome');
// 00:30 dell'11 dicembre in Italia e' ancora l'11, non il 10
assert.equal(ctx._ymd(new Date(2026,11,11,0,30)),'2026-12-11');
assert.equal(ctx._ymd(new Date(2026,6,1,1,15)),'2026-07-01');
// piano di ripiego: ogni intervento cade il lunedi' della sua settimana ISO, nel mese previsto
let plan;try{plan=ctx.generateFallbackPlan({zones:[{id:'A'}]},{grassMixture:'microterme'});}catch(e){console.log('stub mancante:',e.message);throw e;}
assert.ok(plan.length>=5);
for(const op of plan){
  const d=new Date(op.date+'T12:00:00');
  assert.equal(d.getDay(),1,op.name+' non e\' un lunedi\': '+op.date);
  assert.equal(ctx._isoWeek(d),op.week,op.name+' settimana '+op.week+' != '+op.date);
}
const ar=plan.find(o=>/verticut/.test(o.name));
assert.equal(ar.date.slice(5,7),'03','arieggiatura di settimana 9 deve cadere a marzo, non a febbraio');
console.log('date-locali ok',plan.map(o=>o.date+' S'+o.week).join(', '));
