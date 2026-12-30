'use strict';
const clone=x=>structuredClone(x),localized=a=>T(a[0],a[1])||a[0]||a[1]||''
const panel=$('#panel'),fields=$('#fields')
let owner=false,editing=false,previewing=false,busy=false,steps=[],saved,data,timer,formDirty=false,pending=false
const labels={areas:'연구 분야',papers:'논문',programs:'비교과 프로그램',studies:'연구용역',courses:'강의',records:'약력'}
const bindings=$$('[data-en]:not(#cvPrograms),.label,#fullName,.degree,.email,a[href^="tel:"],.bottom>span,.title small')
// Keep existing line numbers in exported content files when adding a CV link.
if($('#cvPrograms'))bindings.push($('#cvPrograms'))
bindings.forEach((el,i)=>{
 const key=el.id||'line'+i,ko=el.innerHTML.includes('<br>')?el.innerHTML.split('<br>').map(s=>s.trim()).join('\n'):el.textContent
 el.dataset.line=key;defaults.text[key]??=[ko,el.dataset.en||ko]
})
const titles=new Map([['.lead','첫 화면 소개'],['#fullName','영문 이름'],['.degree','학위'],['.label','전공'],['.position strong','이름 · 직위'],['.position span','소속'],['.email','이메일'],['a[href^="tel:"]','전화번호'],['.bio','소개글'],['.footgrid p','연락처 안내']])
function fillText(){
 for(const el of bindings)el.textContent=localized(data.text[el.dataset.line])
 const email=$('.email').textContent.trim(),phone=$('a[href^="tel:"]')
 $$('a[href^="mailto:"]').forEach(a=>a.href='mailto:'+encodeURIComponent(email).replace('%40','@'))
 phone.href='tel:'+phone.textContent.replace(/[^+0-9]/g,'').replace(/^0/,'+82')
 $$('#cvLinks a:first-child,.btn.solid').forEach(a=>a.href=cvLink(data.cv))
 $('.portrait').src=data.portrait
 $('.hero').style.setProperty('--stadium','url("'+data.background+'")')
 $('.hero').classList.toggle('custom',data.background!=='stadium.webp')
}
function draw(){
 const safe=JSON.parse(JSON.stringify(data),(_,x)=>typeof x==='string'?esc(x):x)
 ;({areas,programs,studies,courses,records}=safe)
 papers=data.papers
 render()
}
function remember(next){
 if(JSON.stringify(data)===JSON.stringify(next))return
 steps.push(data);if(steps.length>40)steps.shift()
 data=next;draw()
}
function mutate(cb){const next=clone(data);cb(next);remember(next)}
function notice(str){
 clearTimeout(timer);$('#message').textContent=str;$('#message').hidden=false
 timer=setTimeout(()=>$('#message').hidden=true,4200)
}
function embed(file){
 return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.onerror=()=>reject(Error('파일을 읽을 수 없습니다.'))
   reader.readAsDataURL(file)
 })
}
let linkPDF,oldPDF
function cvLink(path){
 if(!path.startsWith('data:'))return path
 if(path===oldPDF)return linkPDF
 if(linkPDF)URL.revokeObjectURL(linkPDF)
 const bytes=Uint8Array.from(atob(path.split(',')[1]),c=>c.charCodeAt(0))
 linkPDF=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));oldPDF=path
 return linkPDF
}
function node(tag,parent,cls='',label=''){
 const n=document.createElement(tag);n.className=cls;n.textContent=label;parent.append(n);return n
}
function btn(parent,label,fn,cls=''){
 const b=node('button',parent,cls,label);b.type='button';b.onclick=fn;return b
}
function decorate(){
 const on=editing&&!previewing
 document.body.classList.toggle('editing',on);document.body.classList.toggle('working',editing)
 $('#startEdit').hidden=!owner||editing
 $('#editBar').hidden=!editing
 $('#editState').textContent=previewing?'미리보기':dirty()?'초안 수정 중':'로컬 편집'
 $('#undo').disabled=!steps.length
 $('#undo').hidden=previewing
 $('#preview').textContent=previewing?'편집으로':'미리보기'
 $('#save').disabled=!dirty()||busy
 $('#save').textContent=busy?'저장 중…':'파일 저장'
 $$('.manage').forEach(el=>el.remove())
 if(!on)return
 const hero=node('div',$('.info'),'manage heroControls')
 for(const [key,label] of [['portrait','프로필 사진'],['background','배경 사진'],['cv','이력서 PDF']])btn(hero,label+' 변경',()=>fileDialog(key,label))
 for(const [key,sel] of Object.entries({areas:'#research .title',papers:'#papers .title',programs:'#programs .projectHeading',studies:'#commissioned .projectHeading',courses:'#teaching .title',records:'#about .title'})){
  btn($(sel),labels[key]+' 관리',()=>manage(key),'manage')
 }
}
const dirty=()=>JSON.stringify(saved)!==JSON.stringify(data)
$('#startEdit').onclick=()=>{editing=true;draw();notice('이 브라우저에서만 작성하는 초안입니다. 공개하려면 파일을 저장한 뒤 GitHub에 올리세요.')}
$('#preview').onclick=()=>{if(!busy){previewing=!previewing;draw()}}
$('#undo').onclick=()=>{if(steps.length&&!busy){data=steps.pop();draw()}}
$('#finish').onclick=()=>{
 if(busy||dirty()&&!confirm('저장하지 않은 변경 사항을 버리고 나갈까요?'))return
 data=clone(saved);steps=[];editing=previewing=false;draw()
}
$('#save').onclick=()=>{
 if(!owner||!dirty()||pending)return
 const file=new Blob(['const defaults = ',JSON.stringify(data,null,1),';\n'],{type:'text/javascript;charset=utf-8'})
 if(file.size>23*1024*1024){alert('파일이 큽니다. 사진 용량을 줄인 후 다시 시도하세요.');return}
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download='content.js'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 saved=clone(data);steps=[];editing=previewing=false
 draw()
 openPanel('GitHub에 반영하기')
 node('p',fields,'hint','내려받은 파일 이름이 content.js인지 확인하세요. GitHub 저장소에 이 파일을 올리고 Commit changes를 누르면 공개 홈페이지가 갱신됩니다.')
 node('p',fields,'hint','여기에서 편집한 내용은 자동으로 게시되지 않습니다. 다운로드를 취소했다면 아래에서 다시 받으세요.')
 btn(fields,'다시 다운로드',()=>{const a=document.createElement('a');a.download='content.js';a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)})
 const upload=node('a',fields,'choose','GitHub 업로드 열기')
 upload.href='https://github.com/jangnam12/jangnam12.github.io/upload/main';upload.target='_blank';upload.rel='noopener'
 feedback('업로드 후 게시까지 몇 분이 걸릴 수 있습니다.')
}
window.addEventListener('beforeunload',e=>{if(editing&&(dirty()||formDirty||pending)){e.preventDefault();e.returnValue=''}})
function feedback(s){$('#feedback').textContent=s}
function lock(v){
 pending=v;fields.inert=v;$('#apply').disabled=$('#cancelEdit').disabled=v
 feedback(v?'처리 중…':'적용 후 하단의 파일 저장을 누르세요.')
}
function closePanel(){if(!pending&&(!formDirty||confirm('이 창에서 수정한 내용을 취소할까요?')))panel.close()}
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
panel.addEventListener('close',()=>{formDirty=false})
$('#cancelEdit').onclick=closePanel
function openPanel(title,commit){
 formDirty=false
 $('#fieldTitle').textContent=title;fields.replaceChildren()
 $('#apply').hidden=!commit
 $('#apply').onclick=()=>{
  const error=commit?.()
  if(error){feedback(error);return}
  formDirty=false;panel.close()
 }
 lock(false);feedback(commit?'적용 후 하단의 파일 저장을 누르세요.':'변경 후 창을 닫고 하단의 파일 저장을 누르세요.')
 if(!panel.open)panel.showModal()
 fields.scrollTop=0
}
function input(parent,name,obj,k,rows=1){
 const l=node('label',parent,'field',name)
 const el=node(rows>1?'textarea':'input',l)
 if(rows>1)el.rows=rows
 el.value=obj[k];el.oninput=()=>{obj[k]=el.value;formDirty=true}
 return el
}
function dual(parent,name,a,rows=1,start=0){
 const group=node('div',parent,'dual')
 input(group,name+' · 한글',a,start,rows);input(group,name+' · EN',a,start+1,rows)
}
function textDialog(el){
 const key=el.dataset.line,a=clone(data.text[key])
 const name=[...titles].find(([sel])=>el.matches(sel))?.[1]||'문구'
 const shared=el.matches('.email,a[href^="tel:"],#fullName,.degree,.bottom>span,.label,.title small')
 openPanel(name+' 수정',()=>{
  if(shared)a[1]=a[0]
  if(!localized(a).trim())return '내용을 입력하세요.'
  if(el.matches('.email')&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a[0]))return '이메일 주소를 확인하세요.'
  mutate(d=>d.text[key]=a)
 })
 if(shared)input(fields,name,a,0)
 else dual(fields,name,a,a.some(s=>s.length>35)?7:2)
 const focus=fields.querySelectorAll('input,textarea')[english&&!shared?1:0]
 focus.focus();focus.select()
}
function fileInput(parent,name,obj,key,pdf=false){
 const box=node('div',parent,'upload'),view=node(pdf?'a':'img',box)
 function update(){
  if(pdf){view.href=cvLink(obj[key]);view.target='_blank';view.rel='noopener';view.textContent='현재 PDF 보기 ↗'}
  else{view.src=obj[key];view.alt=name}
 }
 update()
 const holder=node('div',box),label=node('label',holder,'choose',name+' 선택')
 const f=node('input',label);f.type='file';f.accept=pdf?'application/pdf':'image/jpeg,image/png,image/webp'
 const status=node('span',holder,'hint',(pdf?'PDF':'JPG, PNG, WebP')+' · 최대 15MB')
 f.onchange=async()=>{
  const file=f.files[0];if(!file)return
  try{
   if(!f.accept.split(',').includes(file.type))throw Error('파일 형식을 확인하세요.')
   if(file.size>15*1024*1024)throw Error('15MB 이하의 파일을 선택하세요.')
   lock(true)
   if(!pdf){
    const preview=new Image();preview.src=URL.createObjectURL(file)
    try{await preview.decode()}catch{throw Error('이 사진을 열 수 없습니다.')}finally{URL.revokeObjectURL(preview.src)}
   }
   obj[key]=await embed(file);update();formDirty=true;status.textContent=file.name+' · 파일 선택 완료'
  }catch(e){status.textContent=e.message}
  finally{lock(false);f.value=''}
 }
}
function fileDialog(key,label){
 const draft={[key]:data[key]}
 openPanel(label+' 변경',()=>{mutate(d=>d[key]=draft[key])})
 fileInput(fields,label,draft,key,key==='cv')
 node('p',fields,'hint',key==='cv'?'공개용 이력서를 선택하세요. 두 곳의 PDF 링크가 함께 변경됩니다.':key==='portrait'?'얼굴이 가운데 있는 정면 사진을 권장합니다.':'가로로 긴 사진을 권장합니다. 화면에 맞춰 가장자리가 잘릴 수 있습니다.')
 btn(fields,'기본 파일 사용',()=>{draft[key]=({portrait:'profile.webp',background:'stadium.webp',cv:'Namkyeong_Jang_CV.pdf'})[key];formDirty=true;fields.querySelector('.upload').remove();fileInput(fields,label,draft,key,key==='cv')})
}
function toolsFor(parent,rows,i,change,remove=true){
 const box=node('div',parent,'rowBtns')
 for(const [delta,label] of [[-1,'위로'],[1,'아래로']]){
  const j=i+delta
  btn(box,label,()=>change(j)).disabled=j<0||j>=rows.length
 }
 if(remove)btn(box,'삭제',()=>{if(confirm('이 항목을 삭제할까요?'))change(-1)},'danger')
}
function move(rows,i,j){
 const row=rows.splice(i,1)[0]
 if(j>=0)rows.splice(j,0,row)
}
function nested(parent,name,rows,blank,make,keep=false){
 const container=node('div',parent,'nested'),head=node('div',container,'groupHead')
 node('strong',head,'',name)
 const list=node('div',container)
 function refresh(){
  list.replaceChildren()
  rows.forEach((r,i)=>{
   const group=node('div',list,'item'),h=node('div',group,'groupHead')
   node('b',h,'',keep&&!i?'대표 사진':name+' '+(i+1))
   toolsFor(h,rows,i,j=>{move(rows,i,j);formDirty=true;refresh()},!keep||rows.length>1)
   make(group,r)
  })
 }
 btn(head,'+ 추가',()=>{rows.push(clone(blank));formDirty=true;refresh();list.lastChild.scrollIntoView({block:'nearest'})})
 refresh()
}
function itemName(key,r){
 if(key==='papers')return r[0]+' · '+(r[1]||r[2])
 if(key==='programs')return localized(r.title)
 if(key==='studies')return r[0]+' · '+localized(r.slice(1,3))
 return localized(r[0])
}
function manage(key){
 const rows=data[key]
 openPanel(labels[key]+' 관리')
 const h=node('div',fields,'groupHead')
 node('p',h,'hint','항목을 눌러 수정하세요.')
 if(key!=='records')btn(h,'+ '+labels[key]+' 추가',()=>editItem(key,rows.length),'primary')
 rows.forEach((r,i)=>{
  const line=node('div',fields,'manager')
  btn(line,itemName(key,r),()=>editItem(key,i),'rowName')
  if(key==='records')return
  toolsFor(line,rows,i,j=>{
   const y=fields.scrollTop
   mutate(d=>{
    if(key==='areas'){
     const ids=d.areas.map((_,n)=>n);move(ids,i,j)
     d.papers.forEach(p=>{if(p[7]!==''){const n=ids.indexOf(Number(p[7]));p[7]=n<0?'':String(n)}})
    }
    move(d[key],i,j)
   })
   manage(key);fields.scrollTop=y
  })
 })
}
function creditEditor(program){
 const box=node('div',fields,'nested')
 function renderCredit(){
  box.replaceChildren()
  if(!program.credit){
   btn(box,'+ 자료 출처 추가',()=>{
    program.credit=['','']
    renderCredit()
    box.querySelector('textarea').focus()
   })
   return
  }
  const head=node('div',box,'groupHead')
  node('strong',head,'','자료 출처 (선택)')
  btn(head,'한글·영문 출처 삭제',()=>{
   delete program.credit
   formDirty=true
   renderCredit()
   box.querySelector('button').focus()
  },'danger')
  node('p',box,'hint','비워 둔 언어에서는 출처가 표시되지 않습니다.')
  dual(box,'자료 출처',program.credit,2)
 }
 renderCredit()
}
function editItem(key,i){
 const blank={
  areas:[['',''],['',''],'topic-0.webp'],papers:['','','','','','','',''],courses:[['',''],['','']],studies:['','','','',''],
  programs:{title:['',''],date:['',''],agency:['',''],brief:['',''],badge:['',''],photos:[['stadium.webp','','']],stats:[],notes:[]}
 }
 const exists=!!data[key][i],r=clone(data[key][i]||blank[key])
 openPanel(labels[key]+(exists?' 수정':' 추가'),()=>{
  if(!(key==='papers'||key==='studies'?(r[1].trim()||r[2].trim()):localized(key==='programs'?r.title:r[0]).trim()))return '제목을 입력하세요.'
  if(key==='papers'&&r[6]&&!/^(10\.\d{4,9}\/|https:\/\/)/.test(r[6]))return 'DOI 또는 https:// 로 시작하는 주소를 입력하세요.'
  if(key==='programs'&&!r.credit?.some(s=>s.trim()))delete r.credit
  mutate(d=>{if(!exists&&['papers','programs','studies'].includes(key))d[key].unshift(r);else d[key][i]=r})
  if(key==='papers'){filter=0;$('#query').value='';expanded=true;list()}
 })
 if(key==='papers'){
  input(fields,'연도',r,0)
  input(fields,'국문 제목 · 영문 논문이면 비워 두세요',r,1,2)
  input(fields,'영문 제목',r,2,2)
  ;['저자','학술지','권·호와 페이지','DOI 또는 논문 주소'].forEach((label,j)=>input(fields,label,r,3+j))
  const select=node('select',node('label',fields,'field','관련 연구 분야'))
  select.add(new Option('선택 안 함',''))
  data.areas.forEach((a,j)=>select.add(new Option(localized(a[0]),String(j))))
  select.value=r[7];select.onchange=()=>{r[7]=select.value;formDirty=true}
 }else if(key==='areas'){
  fileInput(fields,'대표 사진',r,2)
  dual(fields,'제목',r[0]);dual(fields,'연구 소개',r[1],7)
 }else if(key==='studies'){
  input(fields,'기간',r,0);dual(fields,'과제명',r,3,1);dual(fields,'발주처',r,2,3)
 }else if(key==='courses'){
  dual(fields,'분류',r[0]);dual(fields,'과목',r[1],4)
 }else if(key==='records'){
  dual(fields,'분류',r[0]);nested(fields,'이력',r[1],['','',''],(p,x)=>{input(p,'기간',x,0);dual(p,'내용',x,3,1)})
 }else if(key==='programs'){
  dual(fields,'프로그램명',r.title,2)
  node('p',fields,'hint','첫 번째 사진이 대표 사진입니다. 추가한 사진은 파일을 선택해 교체하세요.')
  nested(fields,'사진',r.photos,['stadium.webp','',''],(p,x)=>{fileInput(p,'사진',x,0);dual(p,'사진 설명',x,2,1)},true)
  dual(fields,'사진 위 표시 문구',r.badge)
  dual(fields,'기간',r.date);dual(fields,'주관 기관',r.agency,2);dual(fields,'요약',r.brief,4)
  node('p',fields,'hint','처음 두 개의 성과 지표가 목록에 표시됩니다. 단위는 항목명 뒤에 괄호로 넣으세요. 예) 등록 인원(명)')
  nested(fields,'성과 지표',r.stats,['','',''],(p,x)=>{input(p,'수치',x,0);dual(p,'항목명',x,1,1)})
  nested(fields,'상세 설명',r.notes,['','','',''],(p,x)=>{dual(p,'소제목',x);dual(p,'본문',x,5,2)})
  creditEditor(r)
 }
}
document.addEventListener('click',e=>{
 if(!editing||previewing||busy||e.target.closest('#panel,.manage,#editBar,#ko,#en'))return
 const target=e.target
 function handle(fn){e.preventDefault();e.stopImmediatePropagation();fn()}
 const line=target.closest('[data-line]')
 if(line)return handle(()=>textDialog(line))
 if(target.closest('.portrait'))return handle(()=>fileDialog('portrait','프로필 사진'))
 for(const [sel,key] of [['.topic','areas'],['.program','programs'],['.studies li','studies'],['.course','courses'],['#history details','records'],['#results .paper','papers']]){
  const item=target.closest(sel)
  if(item)return handle(()=>editItem(key,key==='papers'?Number(item.dataset.row):$$(sel).indexOf(item)))
 }
},true)
function loadHome(){
 owner=location.protocol==='file:'||new URLSearchParams(location.search).get('edit')==='1'
 data=clone(defaults);saved=clone(data);draw()
 if(location.hash&&$$('nav a, #cvLinks a[href^="#"]').some(a=>a.hash===location.hash))$(location.hash).scrollIntoView({behavior:'instant'})
}
loadHome()
