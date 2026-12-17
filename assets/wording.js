// Keep only the empty stage in a saved file. Inline assets and the viewer are copied verbatim.
const stageSource=stage.outerHTML;
let wordKeys;
onLanguage(()=>{wordKeys={cover:[L('封面标题','Cover'),16],first:[L('第一问之后','First prompt'),27],partners:[L('搭档引子','Agents'),18],topics:[L('话题引子','Topics'),16],guess:[L('揭晓前','Phrase hint'),22],end:[L('结尾','Closing'),27]}});
function openWriting(){
 stopTour();
 const fields=[],groups=[['notebooks',L('年度项目','Projects'),'summary',34]];
 const custom=groups.map(([list,section,field,limit])=>{
  const sub=edition[list]||[];
  if(!sub.length)return '';
  return '<details><summary>'+section+' · '+sub.length+'</summary>'+sub.map((item,j)=>{
   const k='caption'+fields.length,tag=item.tab||item.name||item.code;
   fields.push({k,list,field,j,limit});
   return '<label>'+esc(example(tag))+'<input name="'+k+'" value="'+esc(example(item[field]))+'" maxlength="'+limit+'" autocomplete="off" required></label>'
  }).join('')+'</details>'
 }).join('');
 const card='<h2 id="heading">'+L('改改文字','Edit text')+'</h2><form id="textForm">'+Object.entries(wordKeys).map(([k,[label,max]])=>
  '<label>'+label+'<input name="'+k+'" value="'+esc(words[k])+'" maxlength="'+max+'" required autocomplete="off"></label>').join('')+custom+
  '<div class="checks" role="status">'+L('只改叙述，数据和原句保持不变。','Edit captions only. Data and quotes stay unchanged.')+'</div>'+
  (hasPersonal?'<label class="strip-raw"><input type="checkbox" name="noQuotes">'+(hasQuotes?L('另存时移除 Prompt 摘录和回忆页','Remove excerpts and memory pages from copy'):L('另存时移除项目摘要和反馈页','Remove summaries and feedback from copy'))+'</label>':'')+
  '<button class="paperBtn" type="submit">'+L('应用改动','Apply')+'</button> <button type="button" class="paperBtn copyPage">'+L('另存年报','Save a copy')+'</button>'+
  '<button type="button" class="saveWords">'+L('只导出六句通用文案','Export captions')+' ↓</button></form>'+
  '<p class="tiny">'+L('副本仍含个人统计和白名单短句。分发模板请使用原始 Skill 包。','Copies keep personal stats and common phrases. Share the original template for distribution.')+'</p>';
 $('#more').innerHTML=card;
 if(!drawer.open){drawer.showModal();stage.classList.add('away')}
 drawer.scrollTop=0;
 const form=$('#textForm'),msg=$('.checks');
 function value(k,label,max,original){
  const input=form.elements[k],v=input.value.trim();
  if(v===original)return v;
  if(!v||v.length>max||/[\d%％{}<>@\\/\u0000-\u001f]|sk-|ghp_|eyJ|(?:GPT|codex|kimi|cursor|claude|antigravity|deepseek|hermes|openclaw|copilot|opencode|gemini)\b/i.test(v)){
   msg.textContent=label+L('请用短句，不含数字、比例、工具名或链接。',' — keep it short. No numbers, rates, product names or links.');return null
  }
  if(k==='guess'&&r.phrase&&v.includes(r.phrase)){
   msg.textContent=L('问句里藏了答案，换个说法试试。','Your hint contains the answer.');return null
  }
  return v
 }
 function read(){
  const copy={},personal=JSON.parse(JSON.stringify(edition));
  for(const [k,[label,max]] of Object.entries(wordKeys)){
   const v=value(k,label,max,words[k]);if(!v)return null;
   copy[k]=v
  }
  for(const {k,list,j,field,limit} of fields){
   const v=value(k,L('回忆文案','Caption'),limit,example(edition[list][j][field]));if(!v)return null;
   if(v!==example(edition[list][j][field]))personal[list][j][field]=v
  }
  return {copy,personal}
 }
 form.onsubmit=e=>{
  e.preventDefault();const data=read();if(!data)return;
  for(const k of Object.keys(data.copy)) if(data.copy[k]!==words[k])editedWords.add(k);
  Object.assign(words,data.copy);
  for(const {list,j,field} of fields)edition[list][j][field]=data.personal[list][j][field];
  document.title=f.year+' '+words.cover;drawer.close();show(pos)
 };
 $('.saveWords').onclick=()=>{
  const data=read();if(data)saveText('wording.json',JSON.stringify(data.copy,null,2),'application/json')
 };
 $('.copyPage').onclick=()=>{
  const data=read();if(!data)return;
  const without=!!form.elements.noQuotes?.checked;
  const saved={...payload.words};
  for(const k of Object.keys(data.copy)) if(editedWords.has(k)||data.copy[k]!==words[k])saved[k]=data.copy[k];
  const newData={...payload,words:saved};
  if(without){delete newData.memories;delete newData.edition;delete newData.feedback;
   if(newData.demoEnglish)newData.demoEnglish=Object.fromEntries(Object.entries(newData.demoEnglish).filter(([k])=>Object.hasOwn(f.phrases,k)))
  }
  else if(hasPersonal)newData.edition=data.personal;
  const root=document.documentElement.cloneNode(true);
  root.querySelector('#bloom-dies')?.remove();
  root.querySelectorAll('.frozen,.handoff,.orbit-flash,.segue').forEach(e=>e.remove());
  root.querySelector('#stage').outerHTML=stageSource;
  root.querySelector('#directory').removeAttribute('open');
  root.querySelector('#reels').replaceChildren();
  root.querySelector('#quotes').hidden=true;
  const dialog=root.querySelector('#drawer');dialog.removeAttribute('open');
  dialog.querySelector('#more').replaceChildren();
  root.querySelector('title').textContent=f.year+' '+data.copy.cover;
  root.querySelector('#data').textContent=JSON.stringify(newData).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
  root.removeAttribute('data-guard');
  saveText('Agent-Rewind-'+f.year+(without?L('-统计副本.html','-Stats.html'):L('-个人副本.html','-Private.html')),'<!doctype html>\n'+root.outerHTML,'text/html');
  msg.textContent=L('已生成副本，原文件保持不变。','Copy saved. Original unchanged.')
 }
}
function saveText(name,content,mime){
 const url=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),4500)
}
