'use strict';
const C=RitualCore,$=id=>document.getElementById(id);
const DB='kowtow-v2-private-library',DRAFT='kowtow-v2-draft',LOG='kowtow-v2-confirmed-logs';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{status('本機儲存失敗；請先匯出備份。');return false}};
const status=m=>{$('status').textContent=m;$('status').classList.toggle('hidden',!m)};
let db=read(DB,[]);if(!Array.isArray(db))db=[];
let selected=db[0]?.id||'',draft=null,editId=null,si=0,ei=0,screen='home',runner=null;
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const record=()=>db.find(x=>x.id===selected), latest=()=>record()?.versions?.at(-1)?.profile;
const EMPTY={schemaVersion:2,title:'新定課',revision:'初版',steps:[{title:'新段落',text:'',repeat:1,events:[{type:'confirm',label:'依文確認',count:1}]}]};
const labels={muyu:'木魚',qing:'鳴磬',wait:'靜默等待',confirm:'人工確認'};
const approvedTemplates=window.RitualTemplates||Object.freeze([]);
function btn(text,fn,cls='outline'){const b=document.createElement('button');b.textContent=text;b.className=cls;b.onclick=fn;return b}
function show(s){screen=s;for(const k of ['home','editor','history','runner'])$(k).classList.toggle('hidden',k!==s)}
function home(){
 show('home');const sel=$('profileSelect');sel.replaceChildren();
 if(!db.length){const o=document.createElement('option');o.textContent='尚無已保存定課';o.value='';sel.append(o)}
 for(const p of db){const o=document.createElement('option');o.value=p.id;o.textContent=p.versions.at(-1).profile.title;sel.append(o)}
 if(!record())selected=db[0]?.id||'';sel.value=selected;
 $('resumeDraft').classList.toggle('hidden',!read(DRAFT,null)?.draft);
 for(const name of ['startPractice','editProfile','historyBtn','exportBtn'])$(name).disabled=!record();
 const logs=$('logs');logs.replaceChildren();const l=read(LOG,[]);if(!l.length)logs.textContent='尚無紀錄。';
 for(const x of l.slice(0,10)){const p=document.createElement('p');p.textContent=new Date(x.date).toLocaleString('zh-TW')+'｜'+x.title+'｜本人確認完成';logs.append(p)}
 $('templates').replaceChildren();for(const p of approvedTemplates){const box=document.createElement('div');box.className='version-row';box.textContent=p.title+'（唯讀）';const details=document.createElement('details');const sum=document.createElement('summary');sum.textContent='查看完整 20 段建議儀軌';details.append(sum);for(const step of p.steps){const h=document.createElement('h3');h.textContent=step.title;const body=document.createElement('p');body.style.whiteSpace='pre-wrap';body.textContent=step.text;details.append(h,body)}box.append(details,btn('複製為私人定課',()=>openEditor(C.clone(p),null)));$('templates').append(box)}
 if(approvedTemplates.length)$('templateStatus').textContent='公開建議格式，非正式佛規禮節之統一規定。經文版本及傳承適用性請依道場指導；禮拜、遍數、法器與節奏可於私人副本中調整。';
}
function openEditor(p,owner){draft=C.clone(p);editId=owner;si=0;ei=0;show('editor');renderEditor()}
function stash(){write(DRAFT,{draft,editId});summary()}
function field(container,label,value,change,{type='text',min,max,options}={}){
 const wrap=document.createElement('label');wrap.className='editor-field';const t=document.createElement('span');t.textContent=label;
 let node=document.createElement(type==='textarea'?'textarea':options?'select':'input');
 if(options)for(const [v,n] of options){const o=document.createElement('option');o.value=v;o.textContent=n;node.append(o)}
 else if(type!=='textarea'){node.type=type;if(min!==undefined)node.min=min;if(max!==undefined)node.max=max}
 node.value=value??'';node.oninput=()=>{change(type==='number'?Number(node.value):node.value);stash()};wrap.append(t,node);container.append(wrap);return node
}
function move(a,i,d){const n=i+d;if(n<0||n>=a.length)return i;[a[i],a[n]]=[a[n],a[i]];return n}
function list(container,arr,active,display,select,reorder,remove){
 container.replaceChildren();arr.forEach((a,i)=>{const row=document.createElement('div');row.className='editor-item';const b=btn(display(a,i),()=>select(i),'outline pick'+(i===active?' active':''));const up=btn('↑',()=>reorder(i,-1)),down=btn('↓',()=>reorder(i,1)),del=btn('刪',()=>remove(i));up.disabled=i===0;down.disabled=i===arr.length-1;del.disabled=arr.length<=1;row.append(b,up,down,del);container.append(row)})
}
const evDefault=t=>({type:t,label:'',...(t==='muyu'?{count:1,bpm:60,ratio:1,every:0,bellCount:1,bellBpm:30,pause:0}:t==='qing'?{count:1,bpm:30}:t==='wait'?{seconds:3}:{count:1})});
function renderEditor(){
 $('editTitle').value=draft.title;$('editRevision').value=draft.revision;
 const steps=draft.steps;si=Math.max(0,Math.min(si,steps.length-1));const s=steps[si];ei=Math.max(0,Math.min(ei,s.events.length-1));
 list($('sections'),steps,si,(x,i)=>(i+1)+'. '+x.title,i=>{si=i;ei=0;renderEditor()},(i,d)=>{si=move(steps,i,d);ei=0;stash();renderEditor()},i=>{if(confirm('移除此段落？')){steps.splice(i,1);si=Math.min(si,steps.length-1);ei=0;stash();renderEditor()}});
 const sf=$('sectionFields');sf.replaceChildren();field(sf,'段落名稱',s.title,v=>s.title=v);field(sf,'經文／儀節提示',s.text,v=>s.text=v,{type:'textarea'});field(sf,'整段重複次數',s.repeat,v=>s.repeat=v,{type:'number',min:1,max:100});
 list($('events'),s.events,ei,(x,i)=>(i+1)+'. '+labels[x.type]+(x.label?'｜'+x.label:'')+(x.type==='wait'?' '+x.seconds+' 秒':' ×'+x.count),i=>{ei=i;renderEditor()},(i,d)=>{ei=move(s.events,i,d);stash();renderEditor()},i=>{if(confirm('移除此事件？')){s.events.splice(i,1);ei=Math.min(ei,s.events.length-1);stash();renderEditor()}});
 const e=s.events[ei],ef=$('eventFields');ef.replaceChildren();const type=field(ef,'事件類型',e.type,v=>{s.events[ei]=evDefault(v);renderEditor()},{options:Object.entries(labels)});
 field(ef,'事件名稱／提示',e.label,v=>e.label=v);
 if(e.type==='wait')field(ef,'等待秒數',e.seconds,v=>e.seconds=v,{type:'number',min:0,max:3600});
 else field(ef,e.type==='muyu'?'計數目標（單位）':e.type==='confirm'?'人工確認次數':'敲擊次數',e.count,v=>e.count=v,{type:'number',min:1,max:e.type==='muyu'?10000:1000});
 if(e.type==='muyu'||e.type==='qing')field(ef,'速度 BPM',e.bpm,v=>e.bpm=v,{type:'number',min:e.type==='muyu'?30:1,max:180});
 if(e.type==='muyu'){field(ef,'每一計數單位敲幾下（默念 5:1 設 5）',e.ratio,v=>e.ratio=v,{type:'number',min:1,max:20});field(ef,'每幾單位插入鳴磬（0 關閉；最後一次不觸發）',e.every,v=>e.every=v,{type:'number',min:0,max:10000});field(ef,'每次插入鳴磬數',e.bellCount,v=>e.bellCount=v,{type:'number',min:1,max:20});field(ef,'插入磬 BPM',e.bellBpm,v=>e.bellBpm=v,{type:'number',min:1,max:180});field(ef,'插入鳴磬後停頓秒數',e.pause,v=>e.pause=v,{type:'number',min:0,max:3600})}
 summary()
}
function summary(){try{const p=C.normalize(draft),s=C.stats(p);$('planSummary').textContent='木魚 '+s.muyu+' 下｜磬 '+s.qing+' 下｜人工確認 '+s.confirm+' 次｜自動事件約 '+(s.ms/60000).toFixed(2)+' 分鐘（不含人工確認時間）';$('saveVersion').disabled=false;$('previewSection').disabled=false;$('previewAll').disabled=false}catch(e){$('planSummary').textContent=e.message;$('saveVersion').disabled=true;$('previewSection').disabled=true;$('previewAll').disabled=true}}
function saveVersion(){try{const p=C.normalize(draft);const next=C.clone(db);let rec=next.find(x=>x.id===editId);if(!rec){rec={id:id(),versions:[]};next.push(rec)}rec.versions=C.version(p,rec.versions);if(!write(DB,next))return;db=next;selected=rec.id;try{localStorage.removeItem(DRAFT)}catch{}draft=null;home();status('新版本已保存。')}catch(e){status(e.message)}}
function history(){show('history');const box=$('versions');box.replaceChildren();const r=record();if(!r)return;for(const v of [...r.versions].reverse()){const d=document.createElement('div');d.className='version-row';d.textContent=new Date(v.date).toLocaleString('zh-TW')+'｜'+v.profile.revision+'｜'+v.profile.steps.length+' 段';d.append(btn('以此版建立新草稿',()=>openEditor(v.profile,r.id)));box.append(d)}}
async function importFile(file){try{if(!file||file.size>1000000)throw Error('檔案不可超過 1 MB');const data=C.normalize(JSON.parse(await file.text()));openEditor(data,null);stash();status('匯入草稿完成。請確認內容後儲存新版本。')}catch(e){status('匯入失敗：'+e.message)}}
function download(p){const blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='我的定課.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
let audio,cache={},pendingAudio=null,sources=new Set();
async function prepare(){if(!audio){const K=window.AudioContext||window.webkitAudioContext;if(!K)throw Error('此瀏覽器不支援 Web Audio');audio=new K()}await audio.resume();if(!pendingAudio)pendingAudio=Promise.all([['muyu','muyu.mp3'],['qing','bells.mp3']].map(async ([k,f])=>{const r=await fetch(f);if(!r.ok)throw Error('音源載入失敗');cache[k]=await audio.decodeAudioData(await r.arrayBuffer())})).catch(e=>{pendingAudio=null;throw e});await pendingAudio}
function tone(t){if(!cache[t])return;const s=audio.createBufferSource(),g=audio.createGain();s.buffer=cache[t];g.gain.value=.75;s.connect(g);g.connect(audio.destination);sources.add(s);s.onended=()=>{sources.delete(s);s.disconnect();g.disconnect()};s.start()}
function silence(){for(const s of [...sources])try{s.stop()}catch{}sources.clear()}
async function launch(profile,mode,only=null,speed=1){
 if(runner)return;let p;try{p=C.normalize(profile)}catch(e){status(e.message);return}
 const r={profile:p,mode,only,speed,iterator:C.sequence(p,only),total:C.stats(p,only).events,pos:0,paused:false,waiting:false,timer:null,remaining:0,deadline:0,from:screen,ready:false,current:null,done:false};runner=r;show('runner');$('runMode').textContent=mode==='practice'?'正式修持 · 本次版本鎖定':'預演 · 不計入紀錄';$('runTitle').textContent=p.title;$('runNotice').textContent='自動敲擊只代表提示，不代表本人完成；可隨時停止。';$('advance').classList.add('hidden');$('pauseRun').disabled=true;
 try{if(speed===1)await prepare();if(runner!==r)return;r.ready=true;$('pauseRun').disabled=false;if(document.hidden){r.paused=true;$('pauseRun').textContent='繼續';r.remaining=0;}else if(!r.paused)next(r)}catch(e){if(runner===r){stop();status('音訊無法初始化：'+e.message)}}
}
function next(r){if(runner!==r||r.paused)return;let item=r.iterator.next();if(item.done){r.done=true;$('runEvent').textContent='播放流程結束';$('runProgress').style.width='100%';$('pauseRun').disabled=true;$('advance').classList.toggle('hidden',r.mode!=='practice');$('advance').textContent='本人確認本次完整修持';if(r.mode!=='practice')$('runNotice').textContent='預演完成，未寫入修持紀錄。';return}
 const a=item.value;r.current=a;r.pos++;const s=r.profile.steps[a.si];$('runSection').textContent=s.title;$('runText').textContent=s.text;$('runPos').textContent='第 '+(a.si+1)+'／'+r.profile.steps.length+' 段 · 循環 '+a.rep+'／'+s.repeat;$('runProgress').style.width=100*r.pos/r.total+'%';
 $('runEvent').textContent=labels[a.type]+(a.label?'｜'+a.label:'')+(a.type==='wait'?'\n等待 '+a.ms/1000+' 秒':'\n'+a.n+' / '+a.total)+(a.ratio>1?'（第 '+a.hit+'／'+a.ratio+' 擊）':'');
 if(a.type==='confirm'&&r.mode==='practice'){r.waiting=true;$('advance').textContent='本人確認，繼續';$('advance').classList.remove('hidden');return}
 if((a.type==='muyu'||a.type==='qing')&&r.speed===1)tone(a.type);
 schedule(r,a.type==='confirm'?100:a.ms/r.speed)
}
function schedule(r,ms){r.remaining=Math.max(0,ms);r.deadline=performance.now()+r.remaining;r.timer=setTimeout(()=>{r.timer=null;if(runner===r&&!r.paused)next(r)},r.remaining)}
function pause(){const r=runner;if(!r||r.done||!r.ready)return;if(!r.paused){r.paused=true;if(r.timer!==null){r.remaining=Math.max(0,r.deadline-performance.now());clearTimeout(r.timer);r.timer=null}silence();$('pauseRun').textContent='繼續';$('advance').disabled=true}else{r.paused=false;$('pauseRun').textContent='暫停';$('advance').disabled=false;if(!r.waiting){if(r.pos===0)next(r);else schedule(r,r.remaining)}}}
function stop(){const r=runner;if(!r)return;runner=null;clearTimeout(r.timer);silence();$('pauseRun').textContent='暫停';$('advance').disabled=false;if(r.from==='editor'){show('editor');renderEditor()}else home()}
$('advance').onclick=()=>{const r=runner;if(!r||r.paused)return;if(r.done&&r.mode==='practice'){const l=read(LOG,[]);if(!write(LOG,[{title:r.profile.title,revision:r.profile.revision,date:new Date().toISOString()},...l].slice(0,100)))return;stop();status('已保存本人確認的修持紀錄。');return}if(!r.waiting)return;r.waiting=false;$('advance').classList.add('hidden');next(r)};
$('pauseRun').onclick=pause;$('stopRun').onclick=()=>{stop();status('已停止，不自動記錄完成。')};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&runner&&!runner.paused&&runner.ready&&!runner.done){pause();status('畫面隱藏，已暫停。')}});
window.addEventListener('pagehide',()=>{if(runner){clearTimeout(runner.timer);runner=null;silence()}});
$('profileSelect').onchange=e=>{selected=e.target.value;home()};$('newProfile').onclick=()=>openEditor(EMPTY,null);$('editProfile').onclick=()=>{if(latest())openEditor(latest(),selected)};$('historyBtn').onclick=history;$('historyBack').onclick=home;$('editorBack').onclick=()=>{stash();home()};$('saveVersion').onclick=saveVersion;$('editTitle').oninput=e=>{draft.title=e.target.value;stash()};$('editRevision').oninput=e=>{draft.revision=e.target.value;stash()};$('addSection').onclick=()=>{if(draft.steps.length>=100)return;draft.steps.push(C.clone(EMPTY.steps[0]));si=draft.steps.length-1;ei=0;stash();renderEditor()};$('addEvent').onclick=()=>{const e=draft.steps[si].events;if(e.length>=100)return;e.push(evDefault('confirm'));ei=e.length-1;stash();renderEditor()};
$('previewSection').onclick=()=>launch(draft,'preview',si,Number($('previewSpeed').value));$('previewAll').onclick=()=>launch(draft,'preview',null,Number($('previewSpeed').value));$('startPractice').onclick=()=>{if(latest())launch(latest(),'practice')};$('profileInput').onchange=e=>{importFile(e.target.files?.[0]);e.target.value=''};$('exportBtn').onclick=()=>{if(latest())download(latest())};
let font=25;$('fontUp').onclick=()=>{$('runText').style.setProperty('--fs',(font=Math.min(42,font+2))+'px')};$('fontDown').onclick=()=>{$('runText').style.setProperty('--fs',(font=Math.max(18,font-2))+'px')};
document.querySelectorAll('[data-tone]').forEach(b=>b.onclick=async()=>{try{await prepare();if(screen==='home')tone(b.dataset.tone)}catch(e){status(e.message)}});
home();
$('resumeDraft').onclick=()=>{const old=read(DRAFT,null);if(old?.draft)openEditor(old.draft,old.editId)}
