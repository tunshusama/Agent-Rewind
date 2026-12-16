// Keep only the empty stage in a saved file. Inline assets and the viewer are copied verbatim.
const stageSource=stage.outerHTML;
const wordKeys={cover:['封面标题',16],first:['第一问之后',27],partners:['搭档引子',18],topics:['话题引子',16],guess:['揭晓前',22],end:['结尾',27]};
function openWriting(){
 stopTour();
 const fields=[],groups=[['notebooks','年度项目','summary',34]];
 const custom=groups.map(([list,section,field,limit])=>{
  const sub=edition[list]||[];
  if(!sub.length)return '';
  return '<details><summary>'+section+' · '+sub.length+'</summary>'+sub.map((item,j)=>{
   const k='caption'+fields.length,tag=item.tab||item.name||item.code;
   fields.push({k,list,field,j,limit});
   return '<label>'+esc(tag)+'<input name="'+k+'" value="'+esc(item[field])+'" maxlength="'+limit+'" autocomplete="off" required></label>'
  }).join('')+'</details>'
 }).join('');
 const card='<h2 id="heading">改改文字</h2><form id="textForm">'+Object.entries(wordKeys).map(([k,[label,max]])=>
  '<label>'+label+'<input name="'+k+'" value="'+esc(words[k])+'" maxlength="'+max+'" required autocomplete="off"></label>').join('')+custom+
  '<div class="checks" role="status">只改叙述，数据和原句保持不变。</div>'+
  (hasPersonal?'<label class="strip-raw"><input type="checkbox" name="noQuotes">'+(hasQuotes?'另存时移除 Prompt 摘录和回忆页':'另存时移除项目摘要和反馈页')+'</label>':'')+
  '<button class="paperBtn" type="submit">应用改动</button> <button type="button" class="paperBtn copyPage">另存年报</button>'+
  '<button type="button" class="saveWords">只导出六句通用文案 ↓</button></form>'+
  '<p class="tiny">副本仍含个人统计和白名单短句。分发模板请使用原始 Skill 包。</p>';
 $('#more').innerHTML=card;
 if(!drawer.open){drawer.showModal();stage.classList.add('away')}
 drawer.scrollTop=0;
 const form=$('#textForm'),msg=$('.checks');
 function value(k,label,max,original){
  const input=form.elements[k],v=input.value.trim();
  if(v===original)return v;
  if(!v||v.length>max||/[\d%％{}<>@\\/\u0000-\u001f]|sk-|ghp_|eyJ|(?:GPT|codex|kimi|cursor|claude|antigravity|deepseek|hermes|openclaw|copilot|opencode|gemini)\b/i.test(v)){
   msg.textContent=label+'请用短句，不含数字、比例、工具名或链接。';return null
  }
  if(k==='guess'&&r.phrase&&v.includes(r.phrase)){
   msg.textContent='问句里藏了答案，换个说法试试。';return null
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
   const v=value(k,'回忆文案',limit,edition[list][j][field]);if(!v)return null;
   personal[list][j][field]=v
  }
  return {copy,personal}
 }
 form.onsubmit=e=>{
  e.preventDefault();const data=read();if(!data)return;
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
  const newData={...payload,words:data.copy};
  if(without){delete newData.memories;delete newData.edition;delete newData.feedback}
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
  saveText('Agent-Rewind-'+f.year+(without?'-统计副本.html':'-个人副本.html'),'<!doctype html>\n'+root.outerHTML,'text/html');
  msg.textContent='已生成副本，原文件保持不变。'
 }
}
function saveText(name,content,mime){
 const url=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),4500)
}
