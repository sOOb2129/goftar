"use strict";
/* صورت‌جلسه: letterhead, meeting details, a live A4 preview, Word (.docx) and print / PDF.
   Loaded after app.js and uses its helpers ($, esc, fa, fmtT, persist, renderHist, show, toast, cur). */

/* ---------- letterhead: one for every set of minutes, kept on this device ---------- */
const LH_KEY='stt-lh';
let LH={org:'',unit:'',logo:null,lw:0,lhh:0};
try{Object.assign(LH,JSON.parse(localStorage.getItem(LH_KEY)||'{}'))}catch(e){}
function saveLH(){try{localStorage.setItem(LH_KEY,JSON.stringify(LH))}catch(e){toast('سربرگ ذخیره نشد: فضای مرورگر پر است (لوگوی کوچک‌تری انتخاب کنید).')}}

const lines=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);
function minDefaults(s){
 const d=new Date(s.id);
 return{title:s.name,date:d.toLocaleDateString('fa-IR',{year:'numeric',month:'long',day:'numeric'}),
  time:d.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'}),place:'',people:'',decisions:'',num:'',times:true,sign:true};
}

/* ---------- the document, as HTML (preview and print share it) ---------- */
function letterheadHTML(m,preview){
 const org=LH.org?`<b>${esc(LH.org)}</b>`:(preview?'<b class="ph">نام سازمان</b>':'');
 return `<div class="lh"><div class="org">${org}${LH.unit?`<span>${esc(LH.unit)}</span>`:''}</div>`+
  `<div class="lg">${LH.logo?`<img src="${LH.logo}" alt="">`:''}</div>`+
  `<div class="ref"><span>تاریخ: ${esc(m.date||'')}</span>${m.num?`<span>شماره: ${esc(m.num)}</span>`:''}</div></div>`;
}
function bodyHTML(s,m){
 const people=lines(m.people),dec=lines(m.decisions);
 const info=[['ساعت',m.time],['مکان',m.place],['مدت جلسه',fmtT(s.dur)],['حاضران',people.join('، ')]].filter(x=>x[1]);
 return `<h1 class="dt">صورت‌جلسه</h1>${m.title?`<p class="dtt">${esc(m.title)}</p>`:''}`+
  `<dl class="dinfo">${info.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`+
  (dec.length?`<h2>تصمیم‌ها و اقدامات</h2><ol class="ddec">${dec.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'')+
  `<h2>متن گفتگو</h2><div class="dtx">${s.segs.map(x=>`<p dir="auto"${x.p?' class="pp"':''}>${m.times?`<span class="tm n">${fmtT(x.s)}</span> `:''}${esc(x.t)}</p>`).join('')||'<p>—</p>'}</div>`+
  (m.sign?`<h2>امضای حاضران</h2><div class="sig">${(people.length?people:['تهیه‌کننده']).map(n=>`<div><b>${esc(n)}</b><span>امضا</span></div>`).join('')}</div>`:'');
}

/* ---------- the view ---------- */
let MS=null;  // the session whose minutes are open
const mform=$('#mform');
function openMins(s){
 MS=s;s.minutes=Object.assign(minDefaults(s),s.minutes||{});
 const m=s.minutes;
 for(const el of mform.elements){if(!el.name)continue;
  if(el.type==='checkbox')el.checked=!!m[el.name];else el.value=el.name in LH&&el.closest('#lhset')?(LH[el.name]||''):(m[el.name]||'')}
 drawLogo();$('#dlm').open=false;
 show('mins','none');renderPaper();
}
function drawLogo(){const im=$('#mlogo');im.hidden=!LH.logo;im.innerHTML=LH.logo?`<img src="${LH.logo}" alt="لوگوی سربرگ">`:'';$('#mlogodel').hidden=!LH.logo;$('#mlogobtn span').textContent=LH.logo?'تغییر لوگو':'انتخاب لوگو'}
let pRaf=0,pSave=0;
function renderPaper(){cancelAnimationFrame(pRaf);pRaf=requestAnimationFrame(()=>{if(MS)$('#paper').innerHTML=letterheadHTML(MS.minutes,true)+bodyHTML(MS,MS.minutes)})}
mform.addEventListener('input',e=>{
 const el=e.target;if(!MS||!el.name)return;
 if(el.closest('#lhset')){LH[el.name]=el.value.trim();saveLH()}
 else{
  MS.minutes[el.name]=el.type==='checkbox'?el.checked:el.value;
  if(el.name==='title'&&el.value.trim()){MS.name=el.value.trim();renderHist()}
  clearTimeout(pSave);const s=MS;pSave=setTimeout(()=>persist(s),500);
 }
 renderPaper();
});
mform.addEventListener('submit',e=>e.preventDefault());
$('#mback').onclick=()=>{if(MS)openResult(MS)};
$('#dlmins').onclick=()=>{if(cur)openMins(cur)};
$('#minsbtn').onclick=()=>{if(cur)openMins(cur)};
$('#mprev').onclick=()=>$('#pwrap').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
// logo: scaled down to fit a letterhead (and the browser's small storage), kept as PNG
$('#mlogobtn').onclick=()=>$('#mlogofile').click();
$('#mlogofile').onchange=async()=>{
 const f=$('#mlogofile').files[0];$('#mlogofile').value='';if(!f)return;
 try{
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)});
  const k=Math.min(1,360/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);URL.revokeObjectURL(img.src);
  Object.assign(LH,{logo:c.toDataURL('image/png'),lw:w,lhh:h});saveLH();drawLogo();renderPaper();
 }catch(e){toast('این تصویر باز نشد. یک فایل png یا jpg امتحان کنید.')}
};
$('#mlogodel').onclick=()=>{Object.assign(LH,{logo:null,lw:0,lhh:0});saveLH();drawLogo();renderPaper()};

/* ---------- print / PDF: the browser renders Persian; the letterhead repeats on every page ---------- */
$('#mprint').onclick=()=>{
 if(!MS)return;
 let root=$('#printroot');if(!root){root=document.createElement('div');root.id='printroot';document.body.appendChild(root)}
 root.innerHTML=`<table class="pw"><thead><tr><td>${letterheadHTML(MS.minutes,false)}</td></tr></thead><tbody><tr><td class="paper">${bodyHTML(MS,MS.minutes)}</td></tr></tbody></table>`;
 const t=document.title;document.title=safeName('صورت‌جلسه - '+(MS.minutes.title||MS.name));
 addEventListener('afterprint',()=>{document.title=t},{once:true});
 setTimeout(()=>print(),60);
};

/* ---------- Word (.docx): Office Open XML written here, packed in a stored (uncompressed) zip ---------- */
const xe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const isAr=ch=>/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(ch),isL=ch=>/[A-Za-z\u00C0-\u024F]/.test(ch);
// text -> runs, split where the script changes (Persian runs are marked right-to-left; neutrals follow the run they are in)
function runs(text,o={}){
 const out=[];let cur='',dir=null;
 for(const ch of String(text)){const d=isAr(ch)?'r':isL(ch)?'l':null;if(d&&dir&&d!==dir){out.push([cur,dir]);cur=''}if(d)dir=d;cur+=ch}
 if(cur)out.push([cur,dir||'r']);
 return out.map(([t,d])=>`<w:r><w:rPr>${o.font?`<w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/>`:''}${o.b?'<w:b/><w:bCs/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:''}${d==='r'?'<w:rtl/>':''}</w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>`).join('');
}
const firstDir=t=>{for(const ch of String(t)){if(isAr(ch))return'r';if(isL(ch))return'l'}return'r'};
// a paragraph: right-to-left unless it starts in a Latin script (an English sentence reads left-to-right)
function para(content,o={}){
 const rtl=o.dir?o.dir==='r':true;
 const pPr=`<w:pPr>${o.style?`<w:pStyle w:val="${o.style}"/>`:''}${o.keep?'<w:keepNext/>':''}${o.border?'<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="4" w:color="8A8A8A"/></w:pBdr>':''}${o.space?`<w:spacing ${o.space}/>`:''}${rtl?'<w:bidi/>':''}${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>`;
 return `<w:p>${pPr}${content}</w:p>`;
}
const P=(t,o={})=>para(runs(t,o),{...o,dir:o.dir||firstDir(t)});
const NB='<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
function table(cols,cells){  // cells: arrays of paragraph XML, one per column
 return `<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="5000" w:type="pct"/>${NB}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr>`+
  `<w:tblGrid>${cols.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`+
  cells.map(row=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${row.map((c,i)=>`<w:tc><w:tcPr><w:tcW w:w="${cols[i]}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${c||P('')}</w:tc>`).join('')}</w:tr>`).join('')+`</w:tbl>`;
}
function logoRun(){
 if(!LH.logo)return'';
 const h=548640,w=Math.min(Math.round(h*(LH.lw/LH.lhh||1)),1463040);  // 0.6 in tall, at most 1.6 in wide (EMU)
 const hh=Math.round(w/(LH.lw/LH.lhh||1));
 return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${w}" cy="${hh}"/><wp:docPr id="1" name="logo"/>`+
  `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">`+
  `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr>`+
  `<pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`+
  `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${w}" cy="${hh}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}
const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
const XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
function docxParts(s,m){
 const people=lines(m.people),dec=lines(m.decisions);
 const header=XH+`<w:hdr ${NS}>`+table([3700,2100,3700],[[
   (LH.org?P(LH.org,{b:true,sz:26}):P(''))+(LH.unit?P(LH.unit,{sz:20,color:'555555'}):''),
   para(logoRun(),{jc:'center',dir:'l'}),
   P('تاریخ: '+(m.date||''),{sz:20,jc:'center'})+(m.num?P('شماره: '+m.num,{sz:20,jc:'center'}):'')
  ]])+para('',{border:true,space:'w:after="0"'})+`</w:hdr>`;
 const footer=XH+`<w:ftr ${NS}>`+para(runs('صفحه ',{sz:18,color:'666666'})+
   '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>',{jc:'center'})+`</w:ftr>`;
 const info=[['ساعت',m.time],['مکان',m.place],['مدت جلسه',fmtT(s.dur)],['حاضران',people.join('، ')]].filter(x=>x[1]);
 let body=P('صورت‌جلسه',{style:'Title',jc:'center'})+(m.title?P(m.title,{style:'Subtitle',jc:'center'}):'');
 body+=info.map(([k,v])=>para(runs(k+': ',{b:true})+runs(v),{dir:'r',space:'w:after="60"'})).join('');
 if(dec.length)body+=P('تصمیم‌ها و اقدامات',{style:'Heading1',keep:true})+dec.map((x,i)=>P(fa(i+1)+'. '+x,{dir:'r'})).join('');
 body+=P('متن گفتگو',{style:'Heading1',keep:true});
 body+=s.segs.map(x=>{const d=firstDir(x.t),t=m.times?runs(fmtT(x.s)+'  ',{color:'6B6B6B',sz:18}):'';
  return para(d==='l'?runs(x.t)+(m.times?runs('  '+fmtT(x.s),{color:'6B6B6B',sz:18}):''):t+runs(x.t),{dir:d,jc:'both',space:x.p?'w:before="200" w:after="80"':'w:after="80"'})}).join('');
 if(m.sign){
  const names=people.length?people:['تهیه‌کننده'],rows=[];
  for(let i=0;i<names.length;i+=2)rows.push([0,1].map(j=>names[i+j]?P(names[i+j],{b:true,space:'w:before="240"'})+P('امضا: ..............................',{color:'6B6B6B'}):''));
  body+=P('امضای حاضران',{style:'Heading1',keep:true})+table([4750,4750],rows);
 }
 const doc=XH+`<w:document ${NS}><w:body>${body}`+
  `<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/>`+
  `<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="2268" w:right="1247" w:bottom="1247" w:left="1247" w:header="567" w:footer="567" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`;
 const F='Tahoma';
 const styles=XH+`<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">`+
  `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:cs="${F}" w:eastAsia="${F}"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:bidi="fa-IR"/></w:rPr></w:rPrDefault>`+
  `<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="320" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`+
  `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`+
  `<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="120" w:after="60"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr></w:style>`+
  `<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:sz w:val="26"/><w:szCs w:val="26"/><w:color w:val="444444"/></w:rPr></w:style>`+
  `<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>`+
  `</w:styles>`;
 const files=[
  ['[Content_Types].xml',XH+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>`+
   `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>`+
   `<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>`+
   `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
  ['_rels/.rels',XH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
  ['docProps/core.xml',XH+`<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe('صورت‌جلسه - '+(m.title||s.name))}</dc:title><dc:language>fa-IR</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/,'Z')}</dcterms:created></cp:coreProperties>`],
  ['word/document.xml',doc],['word/styles.xml',styles],['word/header1.xml',header],['word/footer1.xml',footer],
  ['word/_rels/document.xml.rels',XH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`],
 ];
 if(LH.logo)files.push(['word/_rels/header1.xml.rels',XH+`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLogo" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo.png"/></Relationships>`],
  ['word/media/logo.png',Uint8Array.from(atob(LH.logo.split(',')[1]),c=>c.charCodeAt(0))]);
 const enc=new TextEncoder();
 return files.map(([name,d])=>({name,data:typeof d==='string'?enc.encode(d):d}));
}
// zip, "stored" (no compression): local headers, central directory, end record
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipStore(files,type){
 const enc=new TextEncoder(),parts=[],cd=[];let off=0,cdSize=0;
 for(const f of files){
  const nm=enc.encode(f.name),d=f.data,c=crc32(d);
  const h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,0,true);h.setUint16(12,0x21,true);
  h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
  parts.push(h,nm,d);
  const e=new DataView(new ArrayBuffer(46));
  e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x0800,true);e.setUint16(10,0,true);e.setUint16(12,0,true);e.setUint16(14,0x21,true);
  e.setUint32(16,c,true);e.setUint32(20,d.length,true);e.setUint32(24,d.length,true);e.setUint16(28,nm.length,true);e.setUint32(42,off,true);
  cd.push(e,nm);cdSize+=46+nm.length;off+=30+nm.length+d.length;
 }
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...cd,end],{type});
}
function docxBlob(s,m){return zipStore(docxParts(s,m),'application/vnd.openxmlformats-officedocument.wordprocessingml.document')}
$('#mword').onclick=()=>{
 if(!MS)return;
 const blob=docxBlob(MS,MS.minutes),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=safeName('صورت‌جلسه - '+(MS.minutes.title||MS.name))+'.docx';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 toast('فایل Word دانلود شد.');
};
