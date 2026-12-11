// Richieste Elia/Luca 11/12/2026: voto salute vero, settimana del prossimo intervento, meccaniche dopo il concime, confezione aperta.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const ctx=vm.createContext({S:{get:(k,d)=>d}});
vm.runInContext(cut('function lawnlyZoneScore(','function lawnlyAiPlace('),ctx);
const H=ctx.lawnlyHealthScore;
assert.equal(H({analisi:{salute_score:60}}),null,'ripiego 60 inventato');
assert.equal(H({analisi:{salute_score:82.4},zoneScores:{A:82}}),82);
assert.equal(H({analisi:{salute_score:77},integratedDiagnosis:{salute_score:77}}),77);
assert.equal(H(null),null);
// settimana: 4 marzo 2027 (giovedì) -> 1–7 marzo
const nd=cut('const nextDay=(()=>{','\n');
const isoW=cut('function _isoWeek(','\n');
const week=d=>vm.runInNewContext(isoW+';'+nd+';nextDay',{nextOp:{date:d}});
assert.deepEqual({...week('2027-03-04')},{days:'1–7',mon:'mar',wk:'S.9',range:'1–7 marzo'});
assert.equal(week('2027-03-02').range,'1–7 marzo');
assert.equal(week('2027-03-31').range,'29 marzo – 4 aprile');
// B.6
vm.runInContext(cut('function validateOperation(','// B.4')+'return{errors,warnings};}',ctx);
const v=(n,all)=>vm.runInContext('validateOperation',ctx)(n,all,[],null,'microterme');
const conc={id:1,category:'concimazione',name:'Partenza primaverile',date:'2027-03-04',week:10};
const arieg={id:2,category:'meccanica',name:'Arieggiatura',date:'2027-03-18',week:12};
assert.ok(v(arieg,[conc]).warnings.some(w=>/concime/.test(w)),'meccanica dopo concime');
assert.ok(v(conc,[arieg]).warnings.some(w=>/concime/.test(w)),'concime prima di meccanica');
assert.ok(!v({...arieg,date:'2027-02-25',week:9},[conc]).warnings.some(w=>/concime/.test(w)),'meccanica prima: ok');
console.log('OK: salute, settimana, meccaniche/concime');
