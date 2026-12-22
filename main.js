import {windFarm} from './wind.js';
import {terrain} from './terrain.js';
import {network} from './network.js';
import {ambience} from './sound.js';

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const pause=$('.playback'), dialog=$('dialog'), nav=$('#nav');
const topics=['Brutvogelkartierung','Biotopkartierung','Fledermauserfassung'];
const details=[
  'Für einen geplanten Windpark kartieren Fachleute, welche Vogelarten in der Umgebung brüten und wo ihre Reviere liegen.',
  'Bei einer Biotopkartierung erfassen Fachleute die Lebensräume auf Ihrer Fläche, etwa einen Waldrand, eine Wiese oder ein Feuchtgebiet.',
  'Fachleute untersuchen, wo Fledermäuse jagen, welche Flugrouten sie nutzen und welche Bäume als Quartiere infrage kommen.'
];
const examples=['Brutvögel an einem geplanten Windpark erfassen','Biotope entlang eines Waldrands kartieren','Flugrouten und Quartiere von Fledermäusen untersuchen'];

const hero=$('#cinematic'),wind=windFarm(hero),vista=$('.vista'),spotlight=$('.points');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches,model=null,frame=0,last=0,time=0;
const area=$('.model'),drawMap=network(topics,()=>paused);
const links=all('#nav a').map(a=>[a,$(a.hash)]);
let travel=0,approach=0,heroVisible=true,modelVisible=false,manual=-1;
const reasons=[
  'Das Büro hat Erfahrung mit Brutvogelkartierungen für Windparks.',
  'Die Gutachterin arbeitet in Mittelhessen und kennt die Region um Marburg.',
  'Das Büro hat im Frühjahr Zeit. Fachgebiet, Region und Zeitraum passen zusammen.'
];
let step=-1;
function match(index,progress){
  $('.connection').style.setProperty('--progress',progress.toFixed(3));
  if(index===step)return;
  step=index;
  all('.point').forEach((el,i)=>{
    el.classList.toggle('on',i<=index);el.setAttribute('aria-pressed',String(i===index));
  });
  $('#reason').textContent=reasons[index];
}
all('.point').forEach(b=>b.onclick=()=>{
  manual=+b.dataset.step;match(manual,[.15,.55,1][manual]);
});
function paint(){
  if(heroVisible)wind.draw(time,travel);
  if(model&&modelVisible)model.draw(time,approach);
}
function tick(now){
  if(now-last>31){
    if(last)time+=Math.min(.08,(now-last)/1000);
    last=now;paint();
  }
  frame=requestAnimationFrame(tick);
}
function run(){
  const moving=(heroVisible||modelVisible)&&!paused&&!document.hidden&&!dialog.open;
  if(!moving){cancelAnimationFrame(frame);frame=0;last=0}
  else if(!frame)frame=requestAnimationFrame(tick);
}
function onScroll(){
  const h=innerHeight,rect=hero.getBoundingClientRect(),tile=area.getBoundingClientRect();
  const demonstration=$('.connection').getBoundingClientRect();
  const selected=links.filter(([,el])=>el.getBoundingClientRect().top<=h*.44).at(-1)?.[0];
  const end=$('#abschluss').getBoundingClientRect().top<h*.46;
  $('header').classList.toggle('compact',scrollY>45);
  links.forEach(([a])=>a.classList.toggle('active',a===selected&&!end));
  heroVisible=rect.bottom>0&&rect.top<h;
  modelVisible=tile.top<h+20&&tile.bottom>0;
  if(modelVisible&&!model){
    model=terrain($('.diorama'),paint);model.fit();
  }
  travel=paused?0:clamp(scrollY/rect.height);
  approach=paused?0:clamp((tile.top-h*.13)/h);
  hero.style.setProperty('--fade',paused?0:clamp(travel*1.65));
  vista.style.transform='translateY('+travel*17+'%) scale('+(1+travel*.33)+')';
  spotlight.style.opacity=String(1-clamp(travel*5));
  spotlight.inert=travel>.15;
  if(demonstration.top>h||demonstration.bottom<0)manual=-1;
  let progress=paused?1:clamp((h*.94-demonstration.top)/(h*.53));
  if(manual>=0)progress=[.15,.55,1][manual];
  match(manual>=0?manual:progress>=.88?2:progress>.44?1:0,progress);
  run();
  if(paused)paint();
}
let queued=false;
function requestScroll(){
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;onScroll()});
}
function playback(){
  document.body.classList.toggle('paused',paused);
  pause.title=paused?'Animation abspielen':'Animation anhalten';
  pause.setAttribute('aria-label',pause.title);
  pause.innerHTML=icon(paused?'play':'pause');
  onScroll();paint();
}
function fit(){wind.fit();model?.fit();onScroll();paint()}
pause.onclick=()=>{paused=!paused;playback()};
reduce.onchange=()=>{paused=reduce.matches;playback()};
window.addEventListener('scroll',requestScroll,{passive:true});
window.addEventListener('resize',fit);
new ResizeObserver(fit).observe($('main'));
document.addEventListener('visibilitychange',run);
dialog.addEventListener("close",run);

const audio=ambience();
$('.sound').onclick=e=>{
  const b=e.currentTarget;
  try{
    const active=audio();
    b.setAttribute('aria-pressed',String(active));b.innerHTML=icon(active?'loud':'mute');
    b.title=active?'Naturklänge ausschalten':'Naturklänge einschalten';b.setAttribute('aria-label',b.title);
  }catch{b.title='Audio in diesem Browser nicht verfügbar';b.setAttribute('aria-label',b.title);b.disabled=true}
};
all('.time button').forEach(b=>b.onclick=()=>{
  document.body.dataset.time=b.dataset.time;
  all('.time button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
  const dark=b.dataset.time==='nacht';
  $('.field').dataset.focus=dark?'2':'0';
  $('.field span').textContent=dark?'Fledermäuse':'Windpark';
  $('.field').setAttribute('aria-label',dark?'Fledermäuse erkunden':'Windpark erkunden');
  paint();
});

function selectField(i){
  all('[data-field]').forEach((btn,k)=>{
    btn.setAttribute('aria-expanded',String(i===k));$('#explain-'+k).hidden=k!==i;
  });
  all('[data-area]').forEach(btn=>{
    const active=+btn.dataset.area===i;
    btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
  });
  model?.focus(i);requestScroll();
}
all('[data-focus]').forEach(btn=>btn.onclick=()=>{
  selectField(+btn.dataset.focus);
  $('#fachgebiete').scrollIntoView();
});
all('[data-field]').forEach(btn=>btn.onclick=()=>selectField(+btn.dataset.field));
all('[data-area]').forEach(btn=>btn.onclick=()=>selectField(+btn.dataset.area));
all('.tools button').forEach(btn=>btn.onclick=()=>{
  const mode=btn.dataset.tool;model?.tool(mode);
  all('.tools button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  $('.diorama .hint').textContent=mode==='scan'?'Bewegen Sie die Lupe über das Gelände.':'Ziehen Sie das Gelände nach links oder rechts.';
});
selectField(0);
function menu(open){
  nav.classList.toggle('open',open);
  $('.menu').setAttribute('aria-expanded',String(open));
  $('.menu').setAttribute('aria-label',open?'Menü schließen':'Menü öffnen');
  $('.menu').innerHTML=icon(open?'cross':'menu');
}
$('.menu').onclick=()=>menu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const roles=$('[data-role]').parentElement;
let role='client';
function setRole(to){
  role=to;
  const expert=to==='expert';
  $('#perspektiven').classList.toggle('expert',expert);
  all('.photobook img').forEach((el,i)=>el.setAttribute('aria-hidden',String(i!==Number(expert))));
  all('[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.role===to)));
  $('.flip').setAttribute('aria-label',expert?'Zur Perspektive der Auftraggeber wechseln':'Zur Perspektive der Gutachter wechseln');
  $('.story h2').innerHTML=expert?'Wer braucht<br>mein Wissen?':'Wer kartiert<br>meine Fläche?';
  $('.story p').textContent=expert?'Finden Sie Aufträge für Kartierungen und Gutachten, die zu Ihrem Fachgebiet und Ihrem Zeitplan passen.':'Finden Sie Fachleute, die Ihre Region kennen und zum Projektstart Zeit haben.';
  $('.story button').textContent=expert?'Aufträge finden':'Gutachter finden';
  $('.story button').dataset.open=to;
  $('.story').classList.remove('appear'); void $('.story').offsetHeight;$('.story').classList.add('appear');
}
roles.onclick=e=>{const b=e.target.closest('button');if(b&&role!==b.dataset.role)setRole(b.dataset.role)};
$('.flip').onclick=()=>setRole(role==='expert'?'client':'expert');


nav.addEventListener('click',()=>menu(false));
$('.brand').addEventListener('click',()=>menu(false));
const content=$('#content');
function modal(heading,body){
  menu(false);
  content.innerHTML='<h2 id="modal-heading" tabindex="-1">'+heading+'</h2>'+body;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;$('#modal-heading').focus({preventScroll:true});run();
}
$('.close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  }
});
const choices='<div class="choices"><button class="action" data-open="client">'+icon('search')+'Gutachter finden</button><button class="alt" data-open="expert">'+icon('work')+'Aufträge finden</button></div>';
let current={};
function showForm(mode,preset={}){
  const expert=mode==='expert';
  modal(expert?'Aufträge finden':'Gutachter finden',
    '<p>'+(expert?'Wo und in welchem Fachgebiet möchten Sie arbeiten?':'Welche Untersuchung benötigen Sie und wo liegt die Fläche?')+'</p>'+
    '<form id="match"><label>Fachgebiet<select name="field" required>'+topics.map(t=>'<option>'+t+'</option>').join('')+'</select>'+icon('down')+'</label>'+
    '<label>Ort oder PLZ<input type="text" name="place" maxlength="60" required placeholder="z. B. Marburg" autocomplete="off"></label>'+
    '<label>Zeitraum<select name="period"><option>Flexibel</option><option>Frühjahr</option><option>Sommer</option><option>Herbst</option><option>Winter</option></select>'+icon('down')+'</label>'+
    '<div class="choices"><button class="action" type="submit">Beispiel anzeigen</button></div></form>'+
    '<small>Vorschau mit Beispieldaten. Ihre Eingaben bleiben auf diesem Gerät.</small>');
  const form=$('#match');
  for(const key of ['field','place','period'])if(preset[key])form.elements[key].value=preset[key];
  form.elements.place.addEventListener('input',()=>form.elements.place.setCustomValidity(''));
  form.onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form));
    if(!data.place.trim()){form.elements.place.setCustomValidity('Bitte geben Sie einen Ort oder eine PLZ ein.');form.reportValidity();return}
    current={mode,...data};
    const i=topics.indexOf(data.field);
    modal(expert?'Beispielauftrag':'Beispielprofil',
      '<p id="context"></p><h3>'+(expert?examples[i]:['Fachbüro für Ornithologie','Fachbüro für Vegetationskunde','Fachbüro für Fledermausschutz'][i])+'</h3>'+
      '<p>'+(expert?details[i]:['Kartiert Brutreviere und untersucht den Vogelbestand rund um geplante Windparks.','Erfasst Pflanzengesellschaften und bewertet Lebensräume auf Wald- und Offenlandflächen.','Erfasst Fledermausrufe und untersucht potenzielle Quartierbäume.'][i])+'</p>'+
      '<div class="choices"><button class="action" data-open="save">Suchprofil als Text speichern</button><div class="refine"><button class="alt" data-open="edit">Suche ändern</button><button class="alt" data-open="done">Schließen</button></div></div>'+
      '<small>Fiktives Beispiel. Es wurde keine Anfrage verschickt.</small>');
    $('#context').textContent=[data.field,data.place.trim(),data.period].join(' · ');
  }
}
function saveBrief(){
  const expert=current.mode==='expert';
  const lines=[
    'ecoMATCH · '+(expert?'Aufträge finden':'Gutachter finden'),'',
    'Fachgebiet: '+current.field,'Ort oder PLZ: '+current.place.trim(),'Zeitraum: '+current.period,
    '',expert?'Mein Kurzprofil':'Entwurf für eine Projektanfrage',
    expert?'Ich biete '+current.field+' im Raum '+current.place.trim()+' an.':'Ich suche ein Fachbüro für '+current.field+' im Raum '+current.place.trim()+'.',
    current.period==='Flexibel'?'Der Zeitraum ist flexibel.':'Geplanter Zeitraum: '+current.period+'.',
    '',expert?'Offene Angaben für mein Profil':'Offene Angaben für meine Anfrage',
    ...(expert?['- Berufserfahrung und Referenzen','- Verfügbare Kapazität','- Kontaktdaten']:['- Lage und Größe der Fläche','- Gewünschter Leistungsumfang','- Abgabetermin und Kontaktdaten']),
    '','Lokaler Entwurf. Es wurde keine Anfrage versandt.'
  ];
  const url=URL.createObjectURL(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='ecoMATCH-Suchprofil.txt';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
document.addEventListener('click',e=>{
  const id=e.target.closest('[data-open]')?.dataset.open;
  if(!id)return;
  if(id==='done')return dialog.close();
  if(id==='start')return modal('Was suchen Sie?',choices);
  if(id==='region')return showForm('client',drawMap());
  if(id==='edit')return showForm(current.mode,current);
  if(id==='save')return saveBrief();
  if(id.startsWith('request-'))return showForm('client',{field:topics[Number(id.split('-')[1])]});
  if(id==='client'||id==='expert')showForm(id);
});
fit();playback();
