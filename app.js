'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
let english=new URLSearchParams(location.search).get('lang')==='en',papers=[],filter=0,expanded=false
const T=(ko,en)=>english?en:ko, pair=x=>localized(x), plus='<svg aria-hidden="true"><use href="#plus"/></svg>'
let programs,areas,courses,records,studies
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function paper(row){
 let [year,ko,en,authors,journal,pages,key]=row
 const link=/^10\.\d{4,9}\//.test(key)?'https://doi.org/'+key:/^https:\/\//.test(key)?key:''
 const title=T(ko||en,en||ko)
 if(english){
  journal=({'한국스포츠산업경영학회지':'Korean Journal of Sport Management','체육과학연구':'Korean Journal of Sport Science','한국체육학회지':'The Korean Journal of Physical Education'})[journal]||journal
 }
 return '<article class="paper" data-row="'+papers.indexOf(row)+'"><time>'+esc(year)+'</time><div><h3>'+esc(title)+'</h3><p>'+esc(authors)+' · <em>'+esc(journal)+'</em> '+esc(pages)+'</p></div>'+(link?'<a target="_blank" rel="noopener noreferrer" href="'+esc(link)+'" aria-label="'+esc(title)+' ('+T('논문 보기','View article')+')">'+(link.startsWith('https://doi.org/')?'DOI':T('논문 보기','Article'))+'</a>':'')+'</article>'
}
function list(){
 const q=$('#query').value.trim().toLowerCase().replace(/\s/g,'').replace('jang','장남경')
 const found=papers.filter(r=>(filter===0||filter===(r[1]?2:1))&&r.join(' ').toLowerCase().replace(/\s/g,'').replace('jang','장남경').includes(q))
 $('.filters').innerHTML=[T('전체','All'),T('영문 논문','English'),T('국문 논문','Korean')].map((v,i)=>'<button aria-pressed="'+(i===filter)+'" data-i="'+i+'">'+v+'</button>').join('')
 $('#results').innerHTML=(expanded?found:found.slice(0,5)).map(paper).join('')||'<div class="empty"><p>'+T('검색 조건에 맞는 논문이 없습니다.','No publications match your search.')+'</p><button class="clear">'+T('전체 목록 보기','Reset search')+'</button></div>'
 $('.more').innerHTML=found.length>5?'<button aria-expanded="'+expanded+'">'+(expanded?T('접기','Show fewer'):T('논문 '+found.length+'편 모두 보기','View all '+found.length+' papers'))+'</button>':''
}
function detail(i){
 const a=areas[i]
 $('#detail').innerHTML='<img src="'+a[2]+'" alt=""><div class="inside"><h2 id="modalTitle">'+pair(a[0])+'</h2><p>'+pair(a[1])+'</p><strong>'+T('관련 논문','Related publications')+'</strong>'+papers.filter(r=>r[7]===String(i)).map(paper).join('')+'</div>'
 $('dialog').setAttribute('aria-labelledby','modalTitle');$('dialog').showModal();$('dialog').scrollTop=0
}
function galleryImage(photo){
 return '<img loading="lazy" decoding="async" src="'+photo[0]+'" alt="'+localized(photo.slice(1))+'">'
}
function renderProjects(){
 const feature=programs.map((p,i)=>`<article class="program">
 <button class="featurePic" data-project="${i}" aria-haspopup="dialog" aria-label="${pair(p.title)}">${galleryImage(p.photos[0])}${pair(p.badge)?'<small>'+pair(p.badge)+'</small>':''}<span>${plus}</span></button>
 <div class="programDate">${pair(p.date)}</div><h4>${pair(p.title)}</h4><p>${pair(p.brief)}</p>
 <div class="summaryData">${p.stats.slice(0,2).map(([v,k,e])=>'<span>'+T(k.split('(')[0],'')+' <b>'+v+'</b>'+T((k.match(/\(([^)]+)\)$/)?.[1]||''),' '+e.toLowerCase().replace('pt sessions','PT sessions'))+'</span>').join('')}</div>
 <button class="readReport" data-project="${i}" aria-haspopup="dialog" aria-label="${pair(p.title)} · ${T('사진과 성과 보기','View project')}">${T('사진과 성과 보기','Photos & results')}</button></article>`).join('')
 $('#work').innerHTML=`<section id="commissioned" aria-labelledby="researchTitle">
 <div class="projectHeading"><h3 id="researchTitle">${T('연구용역','Commissioned Research')}</h3><span>${T('연구원으로 참여한 과제 '+studies.length+'건','Research team member · '+studies.length+(studies.length===1?' project':' projects'))}</span></div>
 <ul class="studies">${studies.map(([date,ko,en,org,eng])=>`<li><span>${date}</span><strong>${localized([ko,en])}</strong><span>${localized([org,eng])}</span></li>`).join('')}</ul></section>
 <section id="programs" aria-labelledby="programTitle">
 <div class="projectHeading"><h3 id="programTitle">${T('비교과 프로그램','Co-curricular Programs')}</h3><span>${T('학부생 참여','Undergraduate participation')}</span></div>
 <div class="programs">${feature}</div></section>`
}
function openProject(i){
 const p=programs[i],modal=$('dialog'),screen=$('#detail')
 const credit=p.credit?.[english?1:0]?.trim()
 modal.classList.add('projectDialog')
 screen.innerHTML=`<div class="projectInner"><div class="photoViewer">
 <figure><div id="largePhoto"></div><figcaption aria-live="polite"></figcaption></figure>
 <div class="thumbs">${p.photos.length>1?p.photos.map((item,j)=>`<button data-photo="${j}" aria-label="${localized(item.slice(1))}">${galleryImage(item)}</button>`).join(''):''}</div>
 </div><div class="projectInfo"><div class="programDate">${pair(p.date)}</div><h2 id="modalTitle">${pair(p.title)}</h2><p class="programAgency">${pair(p.agency)}</p>
 <dl>${p.stats.map(([v,k,e])=>`<div><dt>${localized([k,e])}</dt><dd>${v}</dd></div>`).join('')}</dl>
 ${p.notes.map(([k,e,body,eng])=>`<h3>${localized([k,e])}</h3><p>${localized([body,eng])}</p>`).join('')}
 ${credit?`<p class="credit">${T('자료','Source')} · ${credit}</p>`:''}</div></div>`
 function selectPhoto(j){
 const item=p.photos[j]
 $('#largePhoto').innerHTML=galleryImage(item).replace('loading="lazy"','loading="eager"')
 $('.photoViewer figcaption').textContent=(p.photos.length>1?(j+1)+' / '+p.photos.length+'  ·  ':'')+localized(data.programs[i].photos[j].slice(1))
 $$('.thumbs button').forEach((b,n)=>b.setAttribute('aria-pressed',n===j))
 }
 selectPhoto(0)
 $('.thumbs').onclick=e=>{const b=e.target.closest('[data-photo]');if(b)selectPhoto(Number(b.dataset.photo))}
 modal.setAttribute('aria-labelledby','modalTitle')
 modal.showModal();modal.scrollTop=0
}
$('#work').onclick=e=>{const b=e.target.closest('[data-project]');if(b)openProject(Number(b.dataset.project))}
$('dialog').addEventListener('close',()=>{$('dialog').classList.remove('projectDialog');$('#detail').replaceChildren()})


function render(){
 document.documentElement.lang=english?'en':'ko'
 document.title=T('장남경 | Namkyeong Jang · 배재대학교 스포츠경영학','Namkyeong Jang, Ph.D. | Sport Management · Pai Chai University')
 fillText()
 $('#ko').setAttribute('aria-pressed',!english);$('#en').setAttribute('aria-pressed',english)
 $('#topics').innerHTML=areas.map((a,i)=>'<button class="topic" aria-haspopup="dialog" data-id="'+i+'"><img alt="" src="'+a[2]+'"><span>'+pair(a[0])+plus+'</span></button>').join('')
 $('#query').placeholder=T('제목, 저자, 연도 검색','Title, author or year')
 renderProjects()
 $('#classes').innerHTML=courses.map(([a,b])=>'<div class="course"><span>'+pair(a)+'</span><p>'+pair(b)+'</p></div>').join('')
 $('#history').innerHTML=records.map(([a,items],i)=>'<details '+(i===0?'open':'')+'><summary>'+pair(a)+plus+'</summary><div>'+items.map(([d,k,e])=>'<div class="time"><span>'+d+'</span><p>'+localized([k,e])+'</p></div>').join('')+'</div></details>').join('')
 list()
 decorate()
 active()
}
function lang(v){
 if(english===v)return
 let current=$('nav [aria-current]')?.hash
 if(current==='#projects' && $('#programs').getBoundingClientRect().top<$('.dock').offsetHeight+48)current='#programs'
 english=v;render();const u=new URL(location.href);u.searchParams.set('lang',T('ko','en'));history.replaceState(null,'',u)
 if(current&&current!=='#top')$(current).scrollIntoView({behavior:'instant'})
}
$('#en').onclick=()=>lang(true);$('#ko').onclick=()=>lang(false)
$('#topics').onclick=e=>{let b=e.target.closest('button');if(b)detail(b.dataset.id)}
$('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()}
$('.filters').onclick=e=>{if(e.target.tagName==='BUTTON'){filter=Number(e.target.dataset.i);expanded=false;list();$('.filters [aria-pressed=true]').focus({preventScroll:true})}}
$('#query').oninput=()=>{expanded=false;list()}
$('#results').onclick=e=>{if(e.target.closest('.clear')){filter=0;$('#query').value='';expanded=false;list();$('#query').focus()}}
$('.more').onclick=e=>{if(e.target.closest('button')){expanded=!expanded;list();if(!expanded)$('#papers').scrollIntoView()}}
let copied
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('.email').textContent);$('#copy').textContent=T('복사 완료','Copied');clearTimeout(copied);copied=setTimeout(()=>$('#copy').textContent=T('주소 복사','Copy email'),1800)}catch{const r=document.createRange();r.selectNodeContents($('.email'));window.getSelection().removeAllRanges();window.getSelection().addRange(r);$('#copy').textContent=T('선택한 주소를 복사하세요','Copy selected text')}}
function showCV(open){
 $('#chooseCV').setAttribute('aria-expanded',open)
 $('#cvLinks').hidden=!open
}
$('#chooseCV').onclick=()=>showCV($('#cvLinks').hidden)
$('#cvLinks').onclick=e=>{
 const link=e.target.closest('a')
 if(!link)return
 if(link.dataset.group!==undefined){
  e.preventDefault()
  const group=$$('#history details')[Number(link.dataset.group)]
  if(!group)return
  group.open=true
  if(location.hash!=='#about')history.pushState(null,'','#about')
  group.querySelector('summary').focus({preventScroll:true})
  group.scrollIntoView({block:'start'})
 }else $('#chooseCV').focus({preventScroll:true})
 showCV(false)
}
document.addEventListener('click',e=>{if(!e.target.closest('.cv'))showCV(false)})
document.addEventListener('focusin',e=>{if(!e.target.closest('.cv'))showCV(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('#cvLinks').hidden){showCV(false);$('#chooseCV').focus()}
})
function active(){
 let current='top'
 for(let a of $$('nav a'))if($(a.hash).getBoundingClientRect().top<$('.dock').offsetHeight+48)current=a.hash.slice(1)
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current='contact'
 $$('nav a').forEach(a=>{if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',active,{passive:true})
