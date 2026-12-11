import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const fn=(name)=>{const i=src.indexOf('function '+name);const j=src.indexOf('\n',i);return src.slice(i,j);};
const state=new Map(),analizzate=[];
const ctx=vm.createContext({console,structuredClone,
  S:{get:(k,d)=>structuredClone(state.get(k)??d)},
  persistZonePhotoMetadata:(a)=>state.set('dss_zone_photos',a),
  readZonePhoto:async(p)=>'img'+p.id,
  runLawnZonePhotoAI:async(img)=>{analizzate.push(img);return {score:60};}});
vm.runInContext(fn('lawnlyZoneScore')+'\n'+fn('lawnlyHealthScore'),ctx);
const e0=src.indexOf('async function enrichOnboardingPhotosWithAI');
vm.runInContext(src.slice(e0,src.indexOf('\n}\n',e0)+3),ctx);
// voto dalla foto più recente con punteggio, media tra zone
state.set('dss_zone_photos',{A:[{id:1,dt:'2026-12-01',aiAnalysis:{score:50}},{id:2,dt:'2026-12-10',aiAnalysis:{score:80}}],B:[{id:3,dt:'2026-11-01',aiAnalysis:{score:70}}],C:[{id:4,dt:'2026-12-11',b64:'x'}]});
assert.equal(ctx.lawnlyZoneScore('A'),80);
assert.equal(ctx.lawnlyZoneScore('C'),null);
assert.equal(ctx.lawnlyHealthScore(null),75,'senza diagnosi il voto viene dalle foto');
state.set('dss_profile',{zones:[{id:'A'},{id:'C'}]});
assert.equal(ctx.lawnlyHealthScore(null),80,'zona B cancellata: non conta');
state.delete('dss_profile');
// senza foto analizzate resta la vecchia regola
state.set('dss_zone_photos',{});
assert.equal(ctx.lawnlyHealthScore({analisi:{salute_score:66}}),null);
assert.equal(ctx.lawnlyHealthScore({analisi:{salute_score:66},zoneScores:{A:66}}),66);
// analisi su richiesta: solo la zona scelta, anche foto non di onboarding, anche analisi senza punteggio
state.set('dss_zone_photos',{A:[{id:5,remoteId:'r5'},{id:6,b64:'x',aiAnalysis:{score:null}},{id:7,b64:'x',aiAnalysis:{score:90}}],B:[{id:8,b64:'x'}]});
await ctx.enrichOnboardingPhotosWithAI({zoneId:'A'});
assert.deepEqual(analizzate,['img5','img6']);
assert.equal(ctx.lawnlyZoneScore('B'),null);
assert.equal(state.get('dss_zone_photos').A[0].aiAnalysis.score,60);
// onboarding invariato: senza zoneId solo foto onboarding
analizzate.length=0;await ctx.enrichOnboardingPhotosWithAI();
assert.deepEqual(analizzate,[]);
console.log('voto-foto ok');
