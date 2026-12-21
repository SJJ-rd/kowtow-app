/* Data-only ritual engine. No private or pending public ritual content. */
(function(root){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const int=(v,min,max,name)=>{const n=Number(v);if(!Number.isInteger(n)||n<min||n>max)throw Error(name+' 必須介於 '+min+'–'+max);return n};
const str=(v,max,name,required=false)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error(name+' 格式不符');return v};
const types=['muyu','qing','wait','confirm'];
function event(e){
 if(!e||!types.includes(e.type))throw Error('不支援的事件');
 const x={type:e.type,label:str(e.label??'',120,'事件名稱')};
 if(e.type==='confirm')return {...x,count:int(e.count??1,1,1000,'確認次數')};
 if(e.type==='wait')return {...x,seconds:int(e.seconds??1,0,3600,'等待秒數')};
 if(e.type==='qing')return {...x,count:int(e.count??1,1,1000,'磬次數'),bpm:int(e.bpm??30,1,180,'磬速度')};
 return {...x,count:int(e.count??1,1,10000,'目標數'),bpm:int(e.bpm??60,30,180,'木魚速度'),ratio:int(e.ratio??1,1,20,'每個計數單位的敲擊數'),every:int(e.every??0,0,10000,'循環鳴磬間隔'),bellCount:int(e.bellCount??1,1,20,'循環磬次數'),bellBpm:int(e.bellBpm??30,1,180,'循環磬速度'),pause:int(e.pause??0,0,3600,'鳴磬後等待秒數')};
}
function normalize(raw){
 if(!raw||typeof raw!=='object')throw Error('無效儀軌');
 // Lossless V1 migration: original text stays as text, no unknown cues inferred.
 if(raw.schemaVersion===1){raw={schemaVersion:2,title:raw.title,revision:raw.revision,steps:raw.steps?.map(s=>{
  if(s.kind==='vows'&&Array.isArray(s.items))return {title:s.title,text:s.text,repeat:1,events:s.items.map((item,i)=>({type:'confirm',label:'第 '+(i+1)+' 願：'+item,count:1}))};
  let ev=s.kind==='kowtow'?{type:'muyu',label:'叩首提示',count:s.target,bpm:s.target===1000?100:60,ratio:1,every:0}:{type:'confirm',label:'依文確認',count:s.kind==='manual'?1:s.target};
  return {title:s.title,text:s.text,repeat:1,events:[ev]}
 })}}
 if(raw.schemaVersion!==2||!Array.isArray(raw.steps)||!raw.steps.length||raw.steps.length>100)throw Error('儀軌格式不符合 V2 規格');
 let cost=0;
 const r={schemaVersion:2,title:str(raw.title,120,'儀軌名稱',true),revision:str(raw.revision??'',120,'版本說明'),steps:raw.steps.map(s=>{
  if(!Array.isArray(s.events)||!s.events.length||s.events.length>100)throw Error('每段需有 1–100 個事件');
  const repeat=int(s.repeat??1,1,100,'段落重複');
  const events=s.events.map(event);
  for(const e of events){cost+=repeat*(e.type==='muyu'?e.count*e.ratio+(e.every?Math.floor((e.count-1)/e.every)*(e.bellCount+1):0):e.type==='wait'?1:e.count)}
  return {title:str(s.title,120,'段落名稱',true),text:str(s.text??'',30000,'經文'),repeat,events};
 })};
 if(cost>150000)throw Error('事件總量超過 150000；請分成多套儀軌');
 if(JSON.stringify(r).length>450000)throw Error('儀軌資料太大');
 return r;
}
function* sequence(profile, only=null){
 for(let si=0;si<profile.steps.length;si++){
  if(only!==null&&only!==si)continue;
  const s=profile.steps[si];
  for(let rep=1;rep<=s.repeat;rep++)for(let ei=0;ei<s.events.length;ei++){
   const e=s.events[ei],base={si,ei,rep,label:e.label};
   if(e.type==='wait'){yield {...base,type:'wait',ms:e.seconds*1000};continue}
   if(e.type==='confirm'){for(let j=1;j<=e.count;j++)yield {...base,type:'confirm',n:j,total:e.count,ms:0};continue}
   if(e.type==='qing'){for(let j=1;j<=e.count;j++)yield {...base,type:'qing',n:j,total:e.count,ms:60000/e.bpm};continue}
   for(let unit=1;unit<=e.count;unit++){
    for(let hit=1;hit<=e.ratio;hit++)yield {...base,type:'muyu',n:unit,total:e.count,hit,ratio:e.ratio,ms:60000/e.bpm};
    if(e.every&&unit%e.every===0&&unit<e.count){
     for(let j=1;j<=e.bellCount;j++)yield {...base,type:'qing',n:j,total:e.bellCount,ms:60000/e.bellBpm,conditional:true};
     if(e.pause)yield {...base,type:'wait',ms:e.pause*1000,conditional:true};
    }
   }
  }
 }
}
function stats(p,only=null){let muyu=0,qing=0,confirm=0,ms=0,events=0;for(const a of sequence(p,only)){events++;ms+=a.ms;if(a.type==='muyu')muyu++;if(a.type==='qing')qing++;if(a.type==='confirm')confirm++}return {muyu,qing,confirm,ms,events}}
function version(profile,previous=[]){return [...previous,{id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),date:new Date().toISOString(),profile:normalize(profile)}]}
const api={clone,normalize,sequence,stats,version,event};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RitualCore=api;
})(typeof window==='undefined'?globalThis:window);
