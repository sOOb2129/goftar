"use strict";
/* گفتار به متن — the page: recording, files, the tinyasr engine (js/worker.js) and the transcript view. */

const MODEL = { url: "models/fa.tzf.gz", file: "fa.tzf", lang: "fa", mb: 35.8, name: "فارسی" };

const IC={home:'M4 11l8-7 8 7M6 9v11h12V9M10 20v-6h4v6',mic:'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3M8 21h8',upload:'M12 16V4M7 9l5-5 5 5M5 20h14',stop:'M7 7h10v10H7z',pause:'M9 5v14M15 5v14',copy:'M9 9h11v11H9zM5 15H4V4h11v1',plus:'M12 5v14M5 12h14',ok:'M4 12l5 5L20 6',video:'M3 7h12v10H3zM15 10l6-3v10l-6-3',wave:'M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4',sun:'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',moon:'M20 14A8 8 0 0110 4a8 8 0 1010 10z',small:'M4 18L9 6l5 12M6 14h6M17 12h5',large:'M3 19L9 5l6 14M5 14h8M18 9v6M15.5 12h6',fold:'M4 4h16v16H4zM15 4v16',menu:'M4 7h16M4 12h16M4 17h16',close:'M6 6l12 12M18 6L6 18',trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',lib:'M4 4h4v16H4zM10 4h4v16h-4zM15.5 5l3.5-1 3 15.5-3.5 1z',doc:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',print:'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',back:'M5 12h14M13 6l6 6-6 6',eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01',redo:'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4'};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
$$('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',ico(b.dataset.i)));
const fa=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const p2=n=>String(n).padStart(2,'0');
const fmtT=sec=>{sec=Math.max(0,Math.floor(sec||0));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return fa(h?`${h}:${p2(m)}:${p2(s)}`:`${p2(m)}:${p2(s)}`)};
const srtT=sec=>{const ms=Math.max(0,Math.round(sec*1000)),h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);return `${p2(h)}:${p2(m)}:${p2(s)},${String(ms%1000).padStart(3,'0')}`};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mb=b=>fa((b/1048576).toFixed(1));
// a file name browsers keep as typed: no path characters; the half-space (which Chrome turns into _) becomes a space
const safeName=t=>String(t).replace(/[\\/:*?"<>|]/g,'-').replace(/\u200c/g,' ').replace(/\s+/g,' ').trim();
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,4500)}
function setStatus(kind,text){const s=$('#st');s.className=kind;s.querySelector('span').textContent=text}

/* ---------- views ---------- */
const VIEWS=['home','recv','proc','res','lib','mins'];
function show(v,navKey){menu(false);VIEWS.forEach(x=>$('#'+x).hidden=x!==v);$$('#nav button').forEach(b=>{const g=b.dataset.go;b.setAttribute('aria-current',String(!!g&&(g===navKey||(!navKey&&g===v))))});$('main').scrollTop=0;scrollTo(0,0)}
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
function go(k){
 if(R){show('recv','rec');if(k!=='rec')toast('ضبط هنوز ادامه دارد. اول آن را تمام یا لغو کنید.');return}
 if(job){show('proc','none');toast('صبر کنید تا تبدیل فعلی تمام شود، یا آن را لغو کنید.');return}
 if(k==='home')show('home');else if(k==='lib'){renderLib();show('lib')}else if(k==='rec')startRec();else if(k==='up'){show('home');$('#file').click()}
}

/* ---------- phone menu: the sidebar as a drop-down panel ---------- */
const aside=document.querySelector('aside');
function menu(open){aside.classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',String(open));$('#menu').innerHTML=ico(open?'close':'menu')}
$('#menu').onclick=e=>{e.stopPropagation();menu(!aside.classList.contains('open'))};
document.addEventListener('click',e=>{if(aside.classList.contains('open')&&!aside.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&aside.classList.contains('open')){menu(false);$('#menu').focus()}});

/* ---------- look ---------- */
const root=document.documentElement;
function setTh(t){root.dataset.th=t;$('#th').innerHTML=ico(t==='light'?'moon':'sun');document.querySelector('meta[name=theme-color]').content=t==='light'?'#fbfaf7':'#242321';try{localStorage.setItem('stt-th',t)}catch(e){}}
let th0='dark';try{th0=localStorage.getItem('stt-th')||'dark'}catch(e){}setTh(th0);
$('#th').onclick=()=>setTh(root.dataset.th==='light'?'dark':'light');
let fs=16;const setFs=d=>{fs=Math.min(20,Math.max(13,fs+d));root.style.fontSize=fs+'px'};
$('#sm').onclick=()=>setFs(-1);$('#lg').onclick=()=>setFs(1);
$('#mini').onclick=()=>document.body.classList.toggle('mini');

/* ---------- engine: tinyasr in js/worker.js ---------- */
const THREADS=self.crossOriginIsolated&&typeof SharedArrayBuffer==='function'?Math.min(4,navigator.hardwareConcurrency||1):1;
const getBuf=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(`${u}: ${r.status}`);return r.arrayBuffer()});
// the relaxed-SIMD build where the browser has it (same results, faster), else the plain one
const pickWasm=n=>getBuf(`wasm/${n}-relaxed.wasm`).catch(()=>null).then(b=>b&&WebAssembly.validate(b)?b:getBuf(`wasm/${n}.wasm`));
async function gunzip(buf){
 const b=new Uint8Array(buf,0,Math.min(2,buf.byteLength));
 if(b[0]!==0x1f||b[1]!==0x8b)return buf;  // already plain (or unpacked by the server)
 return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function fetchGz(u,onProg){
 const r=await fetch(u);if(!r.ok)throw new Error(`${u}: ${r.status}`);
 if(!onProg||!r.body)return gunzip(await r.arrayBuffer());
 const total=+r.headers.get('content-length')||0,rd=r.body.getReader(),parts=[];let got=0;
 for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProg(got,total)}
 return gunzip(await new Blob(parts).arrayBuffer());
}
const E={worker:null,ready:null,model:null,dl:null,pend:null,threads:1,live:null,liveError:null};
function bootEngine(){
 E.model=null;E.pend=null;
 E.ready=(async()=>{
  const[wasm,vad,para,mt]=await Promise.all([pickWasm('tinyasr'),fetchGz('models/silero_vad.onnx.gz'),fetchGz('models/tinypar.tpar.gz').catch(()=>null),THREADS>1?pickWasm('tinyasr-mt').catch(()=>null):null]);
  const w=new Worker('js/worker.js');E.worker=w;
  await new Promise((res,rej)=>{
   w.onmessage=e=>{const m=e.data;if(m.type==='ready'){E.threads=m.threads;w.onmessage=onEngine;res()}else if(m.type==='error')rej(new Error(m.text))};
   w.onerror=e=>{e.preventDefault&&e.preventDefault();rej(new Error(e.message||'worker failed'))};
   w.postMessage({type:'init',wasm,vad,para,mt,threads:THREADS,helperUrl:new URL('js/helper.js',location.href).href},[wasm,vad].concat(para?[para]:[]).concat(mt?[mt]:[]));
  });
 })();
 E.ready.then(idleStatus,err=>{console.error(err);setStatus('err','موتور بالا نیامد: '+err.message)});
 return E.ready;
}
async function idleStatus(){
 if(R||job)return;
 let cached=false;try{cached=!!(await caches.match(MODEL.url))}catch(e){}
 setStatus('ok',E.model?'آماده — مدل فارسی بارگذاری شده':cached?'آماده — مدل فارسی روی این دستگاه است':`آماده — مدل فارسی بار اول دانلود می‌شود (${fa(MODEL.mb)} مگابایت)`);
}
function onEngine(e){
 const m=e.data,p=E.pend;
 if(!p){  // live text while recording: events come without a pending call
  if(m.type==='events'&&E.live)E.live(m.ev);else if(m.type==='error'&&E.liveError)E.liveError(m.text);
  return;
 }
 if(m.type==='error'){E.pend=null;p.reject(new Error(m.text));return}
 if(m.type==='events'&&p.onEvents)p.onEvents(m.ev);
 else if(m.type==='progress'&&p.onProgress)p.onProgress(m.done);
 if(m.type===p.until){E.pend=null;p.resolve(m)}
}
function call(msg,transfer,until,extra){
 return new Promise((resolve,reject)=>{E.pend={resolve,reject,until,...extra};E.worker.postMessage(msg,transfer||[])});
}
// the Persian model: downloaded once (then kept by sw.js), loaded into the worker once per engine
const dlListeners=new Set();
function ensureModel(onProg){
 if(onProg)dlListeners.add(onProg);
 if(!E.model)E.model=(async()=>{
  await E.ready;
  const buf=await fetchGz(MODEL.url,(got,total)=>{E.dl={got,total};dlListeners.forEach(f=>f(got,total))});
  E.dl=null;
  await call({type:'model',file:MODEL.file,buf},[buf],'loaded');
 })().catch(err=>{E.model=null;throw err});
 return E.model.finally(()=>onProg&&dlListeners.delete(onProg));
}
function transcribe(x,onProgress){
 const words=[];
 return call({type:'file',file:MODEL.file,x,lang:MODEL.lang},[x.buffer],'filedone',{
  onEvents:ev=>{for(const e of ev)if(e.type==='commit')words.push(...e.words)},onProgress
 }).then(m=>({words,rtf:m.rtf,lang:m.lang}));
}
function resetEngine(){E.live=E.liveError=null;if(E.pend){E.pend.reject(new Error('cancelled'));E.pend=null}if(E.worker)E.worker.terminate();E.worker=null;bootEngine()}

/* ---------- audio ---------- */
// any audio or video file -> 16 kHz mono float32 (decoded straight at 16 kHz where the browser can)
async function toPcm(blob){
 const ab=await blob.arrayBuffer();
 let ctx;try{ctx=new AudioContext({sampleRate:16000})}catch(e){ctx=new AudioContext()}
 let dec;try{dec=await ctx.decodeAudioData(ab)}finally{ctx.close()}
 if(dec.sampleRate===16000&&dec.numberOfChannels===1)return dec.getChannelData(0).slice();
 const off=new OfflineAudioContext(1,Math.max(1,Math.ceil(dec.duration*16000)),16000),s=off.createBufferSource();
 s.buffer=dec;s.connect(off.destination);s.start();
 return (await off.startRendering()).getChannelData(0).slice();
}
// 16 kHz mono 16-bit WAV: what the model heard (recordings play and seek from it reliably)
function wav(x){
 const n=x.length,b=new DataView(new ArrayBuffer(44+2*n)),str=(o,t)=>{for(let i=0;i<t.length;i++)b.setUint8(o+i,t.charCodeAt(i))};
 str(0,'RIFF');b.setUint32(4,36+2*n,true);str(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);
 b.setUint32(24,16000,true);b.setUint32(28,32000,true);b.setUint16(32,2,true);b.setUint16(34,16,true);str(36,'data');b.setUint32(40,2*n,true);
 for(let i=0,o=44;i<n;i++,o+=2)b.setInt16(o,Math.max(-1,Math.min(1,x[i]))*32767,true);
 return new Blob([b],{type:'audio/wav'});
}
let lock=null;
async function wake(on){try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock){await lock.release();lock=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(R||job))wake(true)});

/* ---------- recording, with live text ---------- */
// The microphone at the device's own rate, resampled to 16 kHz in an AudioWorklet, 40 ms pieces.
// (Processor from tinyasr's web demo, Apache-2.0: linear interpolation over a 3-tap average.)
const CAPTURE=`class P extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.t=0;this.p=0;this.q=0;this.o=[]}
process(i){const c=i[0][0];if(!c)return true;const r=this.r,n=c.length,x=new Float32Array(n);
for(let j=0;j<n;j++){const a=j>0?c[j-1]:this.p,b=c[j],d=j+1<n?c[j+1]:c[j];x[j]=r>=2?(a+b+d)/3:b}
let t=this.t;while(t<n-1){const k=Math.floor(t),f=t-k,a=k<0?this.q:x[k];this.o.push(a+(x[k+1]-a)*f);t+=r}
this.t=t-n;this.p=c[n-1];this.q=x[n-1];
if(this.o.length>=640){const o=Float32Array.from(this.o);this.o=[];this.port.postMessage(o,[o.buffer])}return true}}
registerProcessor("p",P)`;
// raw: without echo cancellation / noise suppression / gain control (the model was trained on raw audio)
async function openMic(raw){
 const stream=await navigator.mediaDevices.getUserMedia({audio:raw?{echoCancellation:false,noiseSuppression:false,autoGainControl:false}:true});
 const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
 try{
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([CAPTURE],{type:'text/javascript'})));
  const src=ctx.createMediaStreamSource(stream),node=new AudioWorkletNode(ctx,'p'),an=ctx.createAnalyser();an.fftSize=1024;
  src.connect(node);src.connect(an);
  if(ctx.state==='suspended')await ctx.resume();
  return{stream,ctx,node,an};
 }catch(e){stream.getTracks().forEach(t=>t.stop());ctx.close();throw e}
}
function closeMic(m){if(!m)return;m.node.port.onmessage=null;m.stream.getTracks().forEach(t=>t.stop());m.ctx.close().catch(()=>{})}

// the microphone could not open: say why, how to fix it, and offer to try again (stays until retried or closed)
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function micHelp(kind){
 const M={
  denied:['میکروفون اجازه ندارد','مرورگر استفاده از میکروفون را برای این سایت بسته است. برای روشن کردنش:',
   IOS?['در آیفون: تنظیمات ← Safari ← میکروفون را روی «اجازه» یا «سؤال» بگذارید.','به این صفحه برگردید و «دوباره امتحان کن» را بزنید.']
      :['روی آیکون قفل یا تنظیمات کنار نوار آدرس بزنید.','«میکروفون» را روی «اجازه» بگذارید.','«دوباره امتحان کن» را بزنید (اگر کار نکرد، یک بار صفحه را رفرش کنید).']],
  missing:['میکروفونی پیدا نشد','میکروفونی به این دستگاه وصل نیست، یا مرورگر به آن دسترسی ندارد. یک میکروفون یا هدست وصل کنید و دوباره امتحان کنید.',[]],
  busy:['میکروفون در دسترس نیست','برنامه‌ی دیگری (مثلاً یک تماس یا جلسه‌ی آنلاین) میکروفون را در اختیار دارد. آن را ببندید و دوباره امتحان کنید.',[]],
  insecure:['ضبط فقط روی https کار می‌کند','این صفحه با آدرس امن باز نشده است. نشانی https سایت را باز کنید.',[]],
  unsupported:['این مرورگر ضبط صدا را پشتیبانی نمی‌کند','با نسخه‌ی جدید Chrome، Edge، Firefox یا Safari امتحان کنید. آپلود فایل در همین مرورگر هم کار می‌کند.',[]]}[kind];
 $('#mh-t').textContent=M[0];$('#mh-p').textContent=M[1];$('#mh-steps').innerHTML=M[2].map(x=>`<li>${esc(x)}</li>`).join('');
 $('#mh-retry').hidden=kind==='insecure'||kind==='unsupported';
 show('home');$('#mhelp').hidden=false;$('#mhelp').scrollIntoView({block:'nearest'});
}
$('#mh-retry').onclick=()=>go('rec');
$('#mh-close').onclick=()=>{$('#mhelp').hidden=true};

let R=null;
async function startRec(){
 if(R)return show('recv','rec');
 if(!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode){micHelp(window.isSecureContext?'unsupported':'insecure');return}
 let mic;
 try{mic=await openMic(true)}
 catch(e){micHelp(e.name==='NotAllowedError'||e.name==='SecurityError'?'denied':e.name==='NotReadableError'?'busy':'missing');return}
 $('#mhelp').hidden=true;
 const r=R={mic,raw:true,chunks:[],n:0,acc:0,t0:performance.now(),paused:false,raf:0,lv:[],buf:new Uint8Array(mic.an.fftSize),last:0,
  live:'wait',committed:[],open:[],tail:[],ctext:'',peak:0,heard:0,stopping:false,dirty:true};
 attach(r);$('#lann').textContent='';
 $('#stop').disabled=$('#pause').disabled=$('#cancel').disabled=false;
 show('recv','rec');setPaused(false);tick();wake(true);setStatus('wait','در حال ضبط');
 // the model may still be downloading: recording goes on, live text starts once it is in
 ensureModel(()=>{r.dirty=true}).then(()=>{if(R===r&&!r.stopping)startLive(r)})
  .catch(err=>{console.error(err);if(R===r){r.live='off';r.dirty=true}});
}
function attach(r){r.mic.node.port.onmessage=ev=>onChunk(r,ev.data)}
function onChunk(r,x){
 if(R!==r||r.paused||r.stopping)return;
 let pk=0;for(let i=0;i<x.length;i++){const v=x[i]<0?-x[i]:x[i];if(v>pk)pk=v}
 r.peak=Math.max(r.peak,pk);r.heard+=x.length;
 // 2 s of (near) zeros from the raw microphone: some setups give sound only with the browser's own processing
 if(r.heard>=2*16000&&r.peak<0.001&&!r.reopening){
  if(r.raw){
   r.raw=false;r.reopening=true;r.heard=0;closeMic(r.mic);
   openMic(false).then(m=>{if(R===r){r.mic=m;r.buf=new Uint8Array(m.an.fftSize);attach(r)}else closeMic(m)})
    .catch(()=>toast('میکروفون دوباره باز نشد.')).finally(()=>{r.reopening=false});
   return;
  }
  if(!r.warned){r.warned=true;toast('صدایی از میکروفون نمی‌آید. ممکن است بی‌صدا باشد یا میکروفون دیگری انتخاب شده باشد.')}
 }
 const q=new Int16Array(x.length);for(let i=0;i<x.length;i++)q[i]=Math.max(-1,Math.min(1,x[i]))*32767;
 r.chunks.push(q);r.n+=x.length;  // kept for the WAV (and the whole-file pass if live text is off)
 if(r.live==='on')E.worker.postMessage({type:'audio',x},[x.buffer]);
}
const i16f=c=>{const f=new Float32Array(c.length);for(let i=0;i<c.length;i++)f[i]=c[i]/32767;return f};
function startLive(r){
 E.live=ev=>onLive(r,ev);
 E.liveError=text=>{console.error(text);if(R===r){r.live='off';r.dirty=true}E.live=E.liveError=null};
 E.worker.postMessage({type:'start',file:MODEL.file,lang:MODEL.lang});
 // what was recorded while the model downloaded, in order; then live
 for(const c of r.chunks){const f=i16f(c);E.worker.postMessage({type:'audio',x:f},[f.buffer])}
 r.live='on';r.dirty=true;
}
function onLive(r,ev){
 for(const e of ev){
  if(e.type==='commit'){r.committed.push(...e.words);r.ctext+=wordsText(e.words,r.ctext);r.ann=((r.ann||'')+' '+wordsText(e.words,'')).trim();r.open=[];r.tail=[]}
  else if(e.type==='replace'){r.committed=e.words.slice();r.ctext=wordsText(r.committed,'');r.open=[];r.tail=[]}
  else if(e.type==='partial'){r.open=e.open||[];r.tail=e.tail||[]}
 }
 r.dirty=true;
}
// words -> text: a space before each word (unless joined, or after a line break); "\n" / "\n\n" are breaks
function wordsText(ws,before){
 let t='',prev=before;
 for(const w of ws){
  if(w.text==='\n'||w.text==='\n\n'){if(prev)t+=w.text;prev=prev?w.text:'';continue}
  t+=(prev&&!/\n$/.test(prev)&&!w.join?' ':'')+w.text;prev=w.text;
 }
 return t;
}
function renderLive(r){
 const st=$('#lst'),box=$('#lbox');
 if(r.live==='on')st.innerHTML='<i class="on"></i>متن زنده';
 else if(r.live==='off')st.innerHTML='<i></i>متن زنده در دسترس نیست؛ بعد از پایان ضبط، متن کامل ساخته می‌شود.';
 else st.innerHTML='<i></i>'+(E.dl?`دریافت مدل گفتار: ${mb(E.dl.got)} از ${E.dl.total?mb(E.dl.total):'؟'} مگابایت (فقط بار اول). ضبط از همین حالا انجام می‌شود و متن زنده بعد از آن می‌آید.`:'در حال آماده کردن مدل گفتار…');
 if(r.ann){$('#lann').textContent=r.ann;r.ann=''}
 const o=wordsText(r.open,r.ctext),t=wordsText(r.tail,r.ctext+o);
 if(!r.ctext&&!o&&!t){box.innerHTML=`<span class="ph">${r.live==='on'?'صحبت کنید؛ متن همین‌جا ظاهر می‌شود.':'…'}</span>`;return}
 const near=box.scrollTop+box.clientHeight>=box.scrollHeight-40;
 if(!box.querySelector('.lc'))box.innerHTML='<span class="lc"></span><span class="lo"></span><span class="lt"></span>';
 const [c,op,tl]=box.children;
 if(c.textContent!==r.ctext)c.textContent=r.ctext;op.textContent=o;tl.textContent=t;
 if(near)box.scrollTop=box.scrollHeight;
}
const elapsed=()=>R?(R.acc+(R.paused?0:performance.now()-R.t0))/1000:0;
function tick(){if(!R)return;$('#clock').textContent=fmtT(elapsed());drawLevel();if(R.dirty){R.dirty=false;renderLive(R)}R.raf=requestAnimationFrame(tick)}
function drawLevel(){
 const c=$('#lv'),dpr=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(!w)return;
 if(c.width!==Math.round(w*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const now=performance.now();
 if(!R.paused&&now-R.last>55){R.last=now;R.mic.an.getByteTimeDomainData(R.buf);let s=0;for(const v of R.buf){const x=(v-128)/128;s+=x*x}R.lv.push(Math.min(1,Math.sqrt(s/R.buf.length)*4.5))}
 const bw=6,gap=3,n=Math.floor(w/(bw+gap));if(R.lv.length>n)R.lv.splice(0,R.lv.length-n);
 const g=c.getContext('2d'),cs=getComputedStyle(root);g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
 const on=cs.getPropertyValue('--brand').trim(),off=cs.getPropertyValue('--ln2').trim(),vis=R.lv.slice(-n);
 for(let i=0;i<n;i++){const v=vis[i],bh=v==null?2:Math.max(2,v*h*.92);g.fillStyle=v==null||R.paused?off:on;
  const x=w-(i+1)*(bw+gap)+gap;  // RTL: oldest at the right, new bars grow toward the left
  g.beginPath();g.roundRect?g.roundRect(x,(h-bh)/2,bw,bh,3):g.rect(x,(h-bh)/2,bw,bh);g.fill()}
}
function setPaused(p){
 if(!R)return;if(p&&!R.paused)R.acc+=performance.now()-R.t0;else if(!p&&R.paused)R.t0=performance.now();
 R.paused=p;$('#live').classList.toggle('p',p);$('#live span').textContent=p?'ضبط متوقف شده':'در حال ضبط';
 $('#pause').innerHTML=ico(p?'mic':'pause')+`<span>${p?'ادامه‌ی ضبط':'مکث'}</span>`;
}
$('#pause').onclick=()=>setPaused(!R.paused);
// 16-bit chunks -> 16 kHz mono WAV: exactly the audio the model heard (word times match it)
function wavI16(chunks,n){
 const h=new DataView(new ArrayBuffer(44)),str=(o,t)=>{for(let i=0;i<t.length;i++)h.setUint8(o+i,t.charCodeAt(i))};
 str(0,'RIFF');h.setUint32(4,36+2*n,true);str(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);
 h.setUint32(24,16000,true);h.setUint32(28,32000,true);h.setUint16(32,2,true);h.setUint16(34,16,true);str(36,'data');h.setUint32(40,2*n,true);
 return new Blob([h,...chunks],{type:'audio/wav'});  // little-endian Int16 on every browser platform
}
async function endRec(save){
 if(!R||R.stopping)return;
 const r=R;r.stopping=true;if(!r.paused)r.acc+=performance.now()-r.t0;r.paused=true;
 cancelAnimationFrame(r.raf);closeMic(r.mic);wake(false);
 const wasLive=r.live==='on';E.live=E.liveError=null;
 const stopSession=()=>wasLive?call({type:'stop'},[],'stopped',{onEvents:ev=>onLive(r,ev)}):Promise.resolve();
 const dur=r.n/16000;
 if(!save||dur<1){R=null;stopSession().catch(()=>{});if(save)toast('ضبط خیلی کوتاه بود.');show('home');idleStatus();return}
 $('#stop').disabled=$('#pause').disabled=$('#cancel').disabled=true;
 $('#live').classList.add('p');$('#live span').textContent='در حال نهایی کردن متن…';
 const t0=performance.now(),audio=wavI16(r.chunks,r.n);
 const name='ضبط ساعت '+new Date().toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'});
 if(wasLive){
  try{
   await stopSession();
   R=null;
   const s={id:Date.now(),name,kind:'audio',dur,from:'میکروفون (زنده)',size:audio.size,rec:true,live:true,media:audio,url:URL.createObjectURL(audio),
    words:r.committed,segs:toSegs(r.committed),ptime:(performance.now()-t0)/1000,speed:null,threads:E.threads};
   S.unshift(s);persist(s);openResult(s);return;
  }catch(err){console.error(err);resetEngine()}  // live text broke at the end: the whole-file pass below
 }
 R=null;
 run({name,blob:audio,kind:'audio',dur,from:'میکروفون',rec:true});  // live text was off: the whole recording, as for a file
}
$('#stop').onclick=()=>endRec(true);
// keyboard: Space pauses or resumes, Enter stops (not while a button, field or editable text has the focus)
document.addEventListener('keydown',e=>{
 if(!R||R.stopping||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button,input,textarea,select,summary,[contenteditable]'))return;
 if(e.key===' '){e.preventDefault();setPaused(!R.paused)}else if(e.key==='Enter'){e.preventDefault();endRec(true)}
});
$('#cancel').onclick=()=>{if(elapsed()<5||confirm('ضبط پاک شود؟'))endRec(false)};
addEventListener('beforeunload',e=>{if(R||job){e.preventDefault();e.returnValue=''}});
$('#recBig').onclick=()=>go('rec');

/* ---------- files ---------- */
const drop=$('#drop'),file=$('#file');
drop.onclick=()=>file.click();drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();file.click()}};
file.onchange=()=>{takeFile(file.files[0]);file.value=''};
addEventListener('dragover',e=>{e.preventDefault();if(!$('#home').hidden)drop.classList.add('drag')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)drop.classList.remove('drag')});
addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag');if(!$('#home').hidden&&!R&&!job)takeFile(e.dataTransfer.files[0])});
function takeFile(f){
 if(!f)return;
 const isV=f.type.startsWith('video/')||(!f.type.startsWith('audio/')&&/\.(mp4|mkv|mov|avi|webm|3gp)$/i.test(f.name));
 const isA=f.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|opus|flac|aac|amr)$/i.test(f.name);
 if(!isV&&!isA){toast('این فایل صوتی یا ویدیویی نیست.');return}
 run({name:f.name,blob:f,kind:isV?'video':'audio',dur:null,from:'فایل'});
}

/* ---------- one job: decode -> model -> transcribe ---------- */
const S=[];let cur=null,job=null;
const STEPS=['آماده‌سازی صدا','دریافت مدل گفتار','تبدیل گفتار به متن','نقطه‌گذاری و پاراگراف‌بندی'];
function drawJob(){
 if(!job)return;const j=job;
 const modelPart=j.needModel?.3:0,decPart=.08,txPart=1-modelPart-decPart;
 const p=j.step===0?0:j.step===1?decPart+modelPart*j.dlFrac:j.step>=2?decPart+modelPart+txPart*j.txFrac:0;
 $('#pbar').style.width=(Math.min(1,p)*100).toFixed(1)+'%';$('#ppct').textContent=fa(Math.floor(Math.min(1,p)*100))+'٪';
 let eta='';
 if(j.step===1&&E.dl)eta=`${mb(E.dl.got)} از ${E.dl.total?mb(E.dl.total):'؟'} مگابایت`;
 else if(j.step===2&&j.txFrac>.03){const el=(performance.now()-j.tx0)/1000,left=el*(1-j.txFrac)/j.txFrac;eta=left<2?'تقریباً تمام':`حدود ${fa(Math.ceil(left))} ثانیه‌ی دیگر`}
 else if(j.step===0)eta='خواندن فایل…';
 $('#peta').textContent=eta;
 const k=j.step===2&&j.txFrac>.995?3:j.step;
 $('#steps').innerHTML=STEPS.map((x,i)=>{
  let note='';
  if(i===1)note=j.needModel?(i===k?` <span class="mut">— ${fa(MODEL.mb)} مگابایت، فقط بار اول</span>`:''):' <span class="mut">— روی این دستگاه بود</span>';
  return `<li class="${i<k?'done':i===k?'now':''}"><b>${i<k?ico('ok'):''}</b><span>${x}${note}</span></li>`}).join('');
}
async function run(o){
 const s={id:Date.now(),name:o.name,kind:o.kind,dur:o.dur,from:o.from,size:o.blob.size,rec:!!o.rec,segs:null,words:null};
 job={s,step:0,dlFrac:0,txFrac:0,needModel:false,tx0:0,cancelled:false};const j=job;
 show('proc','none');$('#pfail').hidden=true;$('#steps').hidden=false;$('#pcancel').textContent='لغو';
 $('#ph').textContent='در حال تبدیل به متن';$('#pprog').hidden=false;$('#pretry').hidden=true;
 $('#pn').innerHTML=`<bdi>${esc(s.name)}</bdi>`;setStatus('wait','در حال تبدیل به متن');wake(true);drawJob();
 const iv=setInterval(drawJob,150);
 try{
  // 1. audio
  let x;
  try{x=await toPcm(o.blob)}catch(e){throw new Error('decode')}
  if(j.cancelled)return;
  s.dur=x.length/16000;$('#pn').innerHTML=`<bdi>${esc(s.name)}</bdi> — <span class="n">${fmtT(s.dur)}</span>`;
  let peak=0;for(let i=0;i<x.length;i+=7)peak=Math.max(peak,Math.abs(x[i]));
  if(peak<0.002)throw new Error('silent');
  s.media=s.rec?wav(x):o.blob;s.url=URL.createObjectURL(s.media);
  // 2. model
  j.step=1;
  await E.ready;
  j.needModel=!E.model||!!E.dl;
  if(!E.model){let c=null;try{c=await caches.match(MODEL.url)}catch(e){}j.needModel=!c}
  await ensureModel((got,total)=>{j.dlFrac=total?got/total:0});
  if(j.cancelled)return;
  // 3. transcription
  j.step=2;j.tx0=performance.now();
  const t0=performance.now();
  const r=await transcribe(x,d=>{j.txFrac=d});
  if(j.cancelled)return;
  s.words=r.words;s.segs=toSegs(r.words);s.ptime=(performance.now()-t0)/1000;s.speed=r.rtf>0?1/r.rtf:null;s.threads=E.threads;
  j.step=4;drawJob();
  S.unshift(s);job=null;persist(s);openResult(s);
 }catch(err){
  if(j.cancelled)return;
  console.error(err);
  const why={decode:['این فایل باز نشد','مرورگر نتوانست صدای این فایل را بخواند. فرمت‌های mp3، m4a، wav، ogg، mp4 و webm مطمئن‌ترند. اگر فایل خیلی بزرگ است، آن را کوتاه‌تر کنید یا روی کامپیوتر امتحان کنید.'],
   silent:['صدایی شنیده نشد','این صدا تقریباً ساکت است. اگر ضبط بود، میکروفون را بررسی کنید و دوباره امتحان کنید.']}[err.message]
   ||['کار نیمه‌تمام ماند',/fetch|Failed|network|NetworkError|: \d{3}/i.test(err.message)?'دانلود مدل گفتار انجام نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.':'خطا: '+err.message];
  $('#steps').hidden=true;$('#pprog').hidden=true;$('#ph').textContent='تبدیل انجام نشد';const f=$('#pfail');f.hidden=false;
  f.innerHTML=`<div class="fail"><b>${why[0]}</b><p>${esc(why[1])}</p></div>`;
  // the way forward: the same file again (a network problem), another file, or a new recording
  const again=!/decode|silent/.test(err.message),btn=$('#pretry');
  const[icon,label,act]=again?['redo','دوباره امتحان کن',()=>run(o)]:o.rec?['mic','ضبط دوباره',()=>go('rec')]:['upload','انتخاب فایل دیگر',()=>{show('home');file.click()}];
  btn.innerHTML=ico(icon)+`<span>${label}</span>`;btn.onclick=act;btn.hidden=false;
  $('#pcancel').textContent='بازگشت';job=null;wake(false);idleStatus();
  if(!/decode|silent/.test(err.message))resetEngine();
 }finally{clearInterval(iv);if(!job)wake(false)}
}
$('#pcancel').onclick=()=>{
 if(!job){show('home');return}
 job.cancelled=true;const wasTx=job.step>=2;job=null;wake(false);
 if(wasTx)resetEngine();  // the worker is busy with this file: start a fresh one
 show('home');idleStatus();
};

// tinyasr words ({text,start,end,join}; "\n" / "\n\n" mark line / paragraph breaks) -> sentences
function toSegs(words){
 const segs=[];let c=null,para=false;
 const flush=()=>{if(c&&c.w.length)segs.push({s:c.w[0].start,e:c.w[c.w.length-1].end,t:c.t.trim(),p:c.p,w:c.w});c=null};
 for(const w of words){
  if(w.text==='\n'||w.text==='\n\n'){flush();if(w.text==='\n\n'&&segs.length)para=true;continue}
  if(!c){c={w:[],t:'',p:para};para=false}
  c.t+=(c.w.length&&!w.join?' ':'')+w.text;c.w.push(w);
  if(/[.!?؟…][»"”)]*$/.test(w.text)||c.w.length>=45||w.end-c.w[0].start>25)flush();
 }
 flush();return segs;
}

/* ---------- search: one spelling for ي/ی, ك/ک, ى and the half-space (ZWNJ) ---------- */
function qRe(q){
 const parts=[...q.replace(/\s+/g,' ')].map(ch=>/[یيى]/.test(ch)?'[یيى]':/[کك]/.test(ch)?'[کك]':ch===' '?'[\\s\u200c]+':ch==='\u200c'?'[\\s\u200c]+':ch.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 return new RegExp(parts.join(''),'gi');
}
function hl(text,re){let out='',i=0;re.lastIndex=0;for(const m of text.matchAll(re)){if(!m[0])break;out+=esc(text.slice(i,m.index))+'<mark>'+esc(m[0])+'</mark>';i=m.index+m[0].length}return out+esc(text.slice(i))}

// the latest three on the home page (shown on phones, where the sidebar is folded away)
function renderRecent(){
 const r=$('#recent');r.hidden=!S.length;if(!S.length)return;
 $('#recl').innerHTML=S.slice(0,3).map(s=>`<button class="li" data-id="${s.id}">${kindIco(s)}<span class="lt"><b>${esc(s.name)}</b><small class="lm"><span>${esc(dayOf(s))}</span><span class="n">${fmtT(s.dur)}</span></small></span></button>`).join('');
}
$('#recl').onclick=e=>{const b=e.target.closest('button[data-id]');const s=b&&S.find(x=>x.id===+b.dataset.id);if(s)openResult(s)};

/* ---------- all meetings: a library, searched across every transcript ---------- */
const dayOf=s=>new Date(s.id).toLocaleDateString('fa-IR',{year:'numeric',month:'long',day:'numeric'});
const kindIco=s=>ico(s.kind==='video'?'video':'wave');
function renderLib(){
 const q=$('#lq').value.trim(),box=$('#libl');
 if(!S.length){box.innerHTML='<p class="empty">هنوز جلسه‌ای ذخیره نشده. هر ضبط یا فایلی که به متن تبدیل شود، اینجا می‌آید.</p>';$('#libc').textContent='';return}
 if(!q){
  box.innerHTML=S.map(s=>`<button class="li" data-id="${s.id}">${kindIco(s)}<span class="lt"><b>${esc(s.name)}</b><small class="lm"><span>${esc(dayOf(s))}</span><span class="n">${fmtT(s.dur)}</span>${s.from?`<span>${esc(s.from)}</span>`:''}</small><span class="lsn" dir="auto">${esc(s.segs[0]?.t||'بدون گفتار')}</span></span></button>`).join('');
  $('#libc').textContent=fa(S.length)+' جلسه';return;
 }
 const re=qRe(q),has=t=>{re.lastIndex=0;return re.test(t)};let total=0,n=0;
 box.innerHTML=S.map(s=>{
  const hits=[];s.segs.forEach((x,k)=>{if(has(x.t))hits.push(k)});
  if(!hits.length&&!has(s.name))return'';
  n++;total+=hits.length;
  return `<article class="lr"><button class="li" data-id="${s.id}" data-q="1">${kindIco(s)}<span class="lt"><b>${hl(s.name,re)}</b><small class="lm"><span>${esc(dayOf(s))}</span><span class="n">${fmtT(s.dur)}</span>${hits.length?`<span>${fa(hits.length)} مورد</span>`:''}</small></span></button>`+
   hits.slice(0,3).map(k=>`<button class="hit" data-id="${s.id}" data-k="${k}"><span class="tm n">${fmtT(s.segs[k].s)}</span><span dir="auto">${hl(s.segs[k].t,re)}</span></button>`).join('')+
   (hits.length>3?`<button class="more" data-id="${s.id}" data-q="1">${fa(hits.length-3)} مورد دیگر در این جلسه</button>`:'')+`</article>`;
 }).join('')||'<p class="empty">در هیچ جلسه‌ای پیدا نشد.</p>';
 $('#libc').textContent=n?`${fa(total)} مورد در ${fa(n)} جلسه`:'';
}
$('#lq').oninput=renderLib;
$('#libl').onclick=e=>{
 const b=e.target.closest('button[data-id]');if(!b)return;const s=S.find(x=>x.id===+b.dataset.id);if(!s)return;
 const q=$('#lq').value.trim();openResult(s,{q:(b.dataset.q||b.dataset.k!=null)?q:'',k:b.dataset.k!=null?+b.dataset.k:null});
};

/* ---------- history, kept on this device (IndexedDB): a refresh or a closed tab loses nothing ---------- */
const DB=(()=>{
 let p=null;
 const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('goftar',1);r.onupgradeneeded=()=>r.result.createObjectStore('sessions',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const tx=(mode,f)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('sessions',mode),q=f(t.objectStore('sessions'));t.oncomplete=()=>res(q.result);t.onerror=t.onabort=()=>rej(t.error)}));
 return{all:()=>tx('readonly',st=>st.getAll()),put:v=>tx('readwrite',st=>st.put(v)),del:id=>tx('readwrite',st=>st.delete(id))};
})();
const KEEP_MEDIA=300*1048576;  // larger files keep their text only (phones have little room)
let asked=false;
async function persist(s){
 if(!window.indexedDB)return;
 if(!asked){asked=true;try{navigator.storage?.persist?.()}catch(e){}}
 const rec={id:s.id,name:s.name,kind:s.kind,dur:s.dur,from:s.from,size:s.size,rec:s.rec,live:!!s.live,ptime:s.ptime,speed:s.speed,threads:s.threads,words:s.words,segs:s.segs,minutes:s.minutes||null};
 try{await DB.put({...rec,media:s.media&&s.media.size<=KEEP_MEDIA?s.media:null})}
 catch(e){try{await DB.put({...rec,media:null});toast('فضای مرورگر کم بود: متن ذخیره شد، ولی صدای آن نه.')}catch(e2){console.error(e2);toast('ذخیره روی این دستگاه انجام نشد؛ قبل از بستن صفحه، متن را دانلود کنید.')}}
}
DB.all().then(list=>{list.sort((a,b)=>b.id-a.id);for(const r of list)if(!S.some(x=>x.id===r.id))S.push({...r,url:null});renderHist()}).catch(e=>console.warn('history:',e));
$('#del').onclick=async()=>{
 if(!cur||!confirm('این متن و صدای آن از تاریخچه‌ی این دستگاه پاک شود؟'))return;
 const s=cur,i=S.indexOf(s);if(i>=0)S.splice(i,1);
 if(media)media.pause();if(s.url)URL.revokeObjectURL(s.url);
 try{await DB.del(s.id)}catch(e){console.warn(e)}
 cur=null;show('home');renderHist();toast('پاک شد.');
};

/* ---------- history list ---------- */
function renderHist(){
 const h=$('#hist');h.innerHTML=S.length?'':'<p class="none">هنوز چیزی تبدیل نشده.</p>';$('#libn').textContent=S.length?fa(S.length):'';
 renderRecent();
 S.slice(0,6).forEach(s=>{const b=document.createElement('button');b.innerHTML=ico(s.kind==='video'?'video':'wave')+`<span>${esc(s.name)}</span><em class="n">${fmtT(s.dur)}</em>`;
  b.setAttribute('aria-current',String(cur===s&&!$('#res').hidden));b.onclick=()=>{if(R||job)return go('res');openResult(s)};h.appendChild(b)});
}

/* ---------- result ---------- */
let media=null,act=-1;
function openResult(s,opt={}){
 cur=s;show('res','none');renderHist();idleStatus();$('#rn').textContent=s.name;$('#rn').title=s.name;$('#q').value='';$('#dlm').open=false;
 if(!s.url&&s.media)s.url=URL.createObjectURL(s.media);
 let tipDone=false;try{tipDone=localStorage.getItem('stt-tip')==='1'}catch(e){}$('#tip').hidden=tipDone;$('.tb').classList.remove('searching');
 $('#dlwav').hidden=!(s.rec&&s.media);$('#swE').setAttribute('aria-checked','false');$('#segs').classList.remove('editing');$('#tech').open=false;
 const words=s.words.filter(w=>!/^\n+$/.test(w.text)).length;
 $('#meta').innerHTML=[['مدت',fmtT(s.dur)],['زبان',MODEL.name],['کلمه',fa(words.toLocaleString('en'))],['جمله',fa(s.segs.length)]].map(([k,v])=>`<span class="pill">${k} <b>${v}</b></span>`).join('');
 const rows=r=>r.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
 $('#info').innerHTML=rows([['منبع',s.from],['نوع',s.kind==='video'?'ویدیو':'صدا'],['حجم',mb(s.size)+' مگابایت']]);
 $('#tinfo').innerHTML=rows([[s.live?'نهایی کردن متن':'زمان پردازش',fa((s.ptime||0).toFixed(1))+' ثانیه'],
  ...(s.speed?[['سرعت',fa(s.speed.toFixed(0))+' برابر سریع‌تر از زمان واقعی']]:[]),['پردازنده',fa(s.threads||1)+' رشته'],['مدل','tinyasr · fa']]);
 $('#player').innerHTML='';
 if(!s.url){media=null;$('#player').innerHTML='<p class="mut">صدای این مورد روی دستگاه ذخیره نشده بود (فایل بزرگ بود)، ولی متن آن اینجاست.</p>';act=-1;renderSegs();landAt(s,opt);return}
 media=document.createElement(s.kind);media.controls=true;media.preload='metadata';media.src=s.url;if(s.kind==='video')media.playsInline=true;
 media.ontimeupdate=follow;media.onerror=()=>{$('#player').innerHTML='<p class="mut">مرورگر نمی‌تواند این فایل را پخش کند، ولی متن آن آماده است.</p>'};
 $('#player').appendChild(media);act=-1;renderSegs();landAt(s,opt);
}
// opened from the library: the search stays highlighted, and the sentence found is shown and cued
function landAt(s,opt){
 if(opt.q){$('#q').value=opt.q;$('.tb').classList.add('searching');renderSegs()}
 if(opt.k==null||!s.segs[opt.k])return;
 act=opt.k;const r=$(`#segs .sg[data-k="${opt.k}"]`);if(r){r.classList.add('act');r.scrollIntoView({block:'center'})}
 const t=s.segs[opt.k].s;if(media){if(media.readyState>=1)media.currentTime=t;else media.addEventListener('loadedmetadata',()=>{media.currentTime=t},{once:true})}
}
function renderSegs(){
 const q=$('#q').value.trim(),box=$('#segs');let hits=0;
 if(!cur.segs.length){box.innerHTML='<p class="empty">در این فایل گفتاری پیدا نشد.</p>';$('#cnt').textContent='';return}
 const re=q?qRe(q):null;
 box.innerHTML=cur.segs.map((x,i)=>{let t=esc(x.t);if(q){const m=x.t.match(re);if(!m)return'';hits+=m.length;t=hl(x.t,re)}
  return `<div class="sg${i===act?' act':''}${x.p&&!q?' pp':''}" data-k="${i}"><button class="tm n" data-k="${i}" aria-label="پخش از ${fmtT(x.s)}">${fmtT(x.s)}</button><p dir="auto"${editing()?' contenteditable="true" spellcheck="false"':''}>${t}</p></div>`}).join('')||'<p class="empty">چیزی پیدا نشد.</p>';
 $('#cnt').textContent=q?fa(hits)+' مورد':fa(cur.segs.length)+' جمله';
}
$('#q').oninput=()=>{$('.tb').classList.toggle('searching',!!$('#q').value.trim());renderSegs()};
// editing: each sentence is typed over in place; copies and downloads use the edited text
const editing=()=>$('#swE').getAttribute('aria-checked')==='true';
const segsBox=$('#segs');
segsBox.addEventListener('input',e=>{const p=e.target.closest('.sg p');if(!p||!cur)return;const g=cur.segs[+p.parentNode.dataset.k];g.t=p.textContent.replace(/\s+/g,' ').trim();g.edited=true;cur.dirty=true});
segsBox.addEventListener('focusout',()=>{if(cur&&cur.dirty){cur.dirty=false;persist(cur)}});
segsBox.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('.sg p')){e.preventDefault();e.target.blur()}});
segsBox.addEventListener('paste',e=>{if(!e.target.closest('.sg p'))return;e.preventDefault();document.execCommand('insertText',false,(e.clipboardData.getData('text/plain')||'').replace(/\s+/g,' '))});
$('#segs').onclick=e=>{const b=e.target.closest('.tm');if(!b||!media)return;
 if(!$('#tip').hidden){$('#tip').hidden=true;try{localStorage.setItem('stt-tip','1')}catch(e){}}media.currentTime=cur.segs[+b.dataset.k].s;media.play().catch(()=>{})};
function follow(){
 const t=media.currentTime+.05;let k=-1;for(let i=0;i<cur.segs.length;i++){if(cur.segs[i].s<=t)k=i;else break}
 if(k===act)return;act=k;$$('#segs .sg').forEach(r=>r.classList.toggle('act',+r.dataset.k===k));
 if($('#swF').getAttribute('aria-checked')==='true'&&k>=0){const r=$(`#segs .sg[data-k="${k}"]`);r&&r.scrollIntoView({block:'nearest',behavior:reduce.matches?'auto':'smooth'})}
}
$$('.sw').forEach(b=>b.onclick=()=>{const v=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(v));if(b.id==='swT')$('#segs').classList.toggle('notime',!v);
 if(b.id==='swE'){$('#segs').classList.toggle('editing',v);renderSegs();if(v){toast('روی هر جمله بزنید و آن را درست کنید؛ تغییرها روی همین دستگاه ذخیره می‌شوند.');$('#segs .sg p')?.focus()}}});
// raw text: just the words, sentences flowing into paragraphs (a blank line between paragraphs), no times
const rawText=()=>{const ps=[[]];for(const x of cur.segs){if(x.p&&ps[ps.length-1].length)ps.push([]);ps[ps.length-1].push(x.t)}return ps.map(p=>p.join(' ')).filter(Boolean).join('\n\n')};
const plain=withT=>cur.segs.map(x=>(x.p?'\n':'')+(withT?`[${fmtT(x.s)}] ${x.t}`:x.t)).join('\n').trim();
$('#copy').onclick=async()=>{const txt=plain($('#swT').getAttribute('aria-checked')==='true');try{await navigator.clipboard.writeText(txt)}catch(e){const a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}toast('متن کپی شد.')};
// the download menu closes on a click elsewhere and on Esc
const dlm=$('#dlm');
document.addEventListener('click',e=>{if(dlm.open&&!dlm.contains(e.target))dlm.open=false});
dlm.addEventListener('keydown',e=>{if(e.key==='Escape'&&dlm.open){dlm.open=false;dlm.querySelector('summary').focus()}});
$$('[data-dl]').forEach(b=>b.onclick=()=>{
 const k=b.dataset.dl,base=safeName(cur.name.replace(/\.[^.]+$/,''));let blob;
 if(k==='wav')blob=cur.media;
 else if(k==='raw')blob=new Blob([rawText()],{type:'text/plain;charset=utf-8'});
 else if(k==='txt')blob=new Blob([plain(true)],{type:'text/plain;charset=utf-8'});
 else if(k==='srt')blob=new Blob([cur.segs.map((x,i)=>`${i+1}\n${srtT(x.s)} --> ${srtT(Math.max(x.e,x.s+.3))}\n${x.t}\n`).join('\n')],{type:'text/plain;charset=utf-8'});
 else blob=new Blob([JSON.stringify({name:cur.name,duration:+cur.dur.toFixed(2),lang:MODEL.lang,model:'tinyasr '+MODEL.file,
   segments:cur.segs.map(x=>({start:+x.s.toFixed(2),end:+x.e.toFixed(2),paragraph:!!x.p,text:x.t,edited:!!x.edited,words:x.w.map(w=>({text:w.text,start:+w.start.toFixed(2),end:+w.end.toFixed(2)}))}))},null,1)],{type:'application/json'});
 if(!blob)return;
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=k==='raw'?`${base}.txt`:k==='txt'?`${base} - با زمان.txt`:`${base}.${k}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);$('#dlm').open=false;
});

/* ---------- start ---------- */
// threads need the page cross-origin isolated; sw.js adds the headers GitHub Pages can't. The first visit reloads
// once the service worker controls the page (once only: without it the page still works, on one thread).
if(!self.crossOriginIsolated&&window.isSecureContext&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
  let tried=false;try{tried=sessionStorage.getItem('stt.coi')==='1';sessionStorage.setItem('stt.coi','1')}catch(e){}
  if(!tried)location.reload();
 }).catch(err=>console.warn('sw.js:',err));
}else if(self.crossOriginIsolated&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
setStatus('wait','در حال آماده‌سازی موتور…');
bootEngine();
