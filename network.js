// Schematic illustration. Map points describe sample cases, not service coverage.
const places=[
  ['Hamburg',223,119,'am Elbrand','auf einer Elbwiese','am Rand eines Hafenbeckens'],
  ['Berlin',385,194,'am Stadtrand','auf einer Brachfläche','in einem Stadtpark'],
  ['Köln',94,309,'in den Rheinauen','an einem Bachlauf','an einer Brücke'],
  ['Marburg',178,314,'im Windpark','am Waldrand','an einer Baumreihe'],
  ['Dresden',402,308,'am Elbufer','auf einer Streuobstwiese','an einer alten Scheune'],
  ['Freiburg',135,521,'am Weinberg','im Grünland','an einem Waldweg'],
  ['München',301,517,'an der Isar','an einem Radweg','entlang einer Allee']
];

const border='M156 16 L166 18 174 32 186 30 190 35 210 31 214 42 204 46 220 54 216 72 234 75 250 65 254 81 243 92 263 102 277 87 289 90 303 79 310 70 325 73 342 60 345 74 357 72 362 92 378 83 389 98 403 99 410 117 431 119 423 146 426 159 406 175 424 194 427 218 436 221 432 233 442 252 437 270 457 285 451 300 461 314 452 332 443 318 432 319 427 309 409 326 420 331 398 342 395 348 379 347 370 357 361 354 349 365 335 370 321 382 307 378 312 393 301 401 312 423 324 424 335 444 357 457 360 468 382 481 381 498 365 502 350 517 355 540 343 542 354 562 344 577 333 565 318 567 306 557 299 571 272 568 256 579 235 575 218 588 203 575 194 581 178 565 167 568 161 554 146 558 132 550 119 556 103 553 100 541 105 534 102 512 108 485 128 463 99 459 87 449 72 454 57 437 62 429 47 408 54 395 42 378 46 362 29 353 39 333 28 318 42 305 31 289 44 271 39 252 61 255 73 241 96 233 97 218 118 209 114 196 98 191 105 174 102 158 112 139 103 116 120 108 143 109 155 124 162 106 174 115 174 98 192 102 190 92 171 82 174 65 160 60 167 52 153 38 160 29Z';

function contours(){
  // March a synthetic elevation field into decorative isolines.
  const height=(x,y)=>Math.sin(x*.038+Math.cos(y*.029)*1.5)+.6*Math.sin(x*.041+y*.027)+Math.cos(y*.044-x*.007)+.15*Math.sin(y*.077+x*.084);
  const grid=Array.from({length:105},(_,i)=>Array.from({length:85},(_,j)=>height(j*6,i*6)));
  let d='';
  for(let i=0;i<104;i++)for(let j=0;j<84;j++){
    const vs=[grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]];
    for(let k=Math.ceil(Math.min(...vs)*4);k<Math.max(...vs)*4;k++){
      const points=[[j,i],[j+1,i],[j+1,i+1],[j,i+1]];
      const cuts=[];
      points.forEach(([x,y],a)=>{
        const b=(a+1)%4,v=k/4;
        if((vs[a]<v)===(vs[b]<v))return;
        const t=(v-vs[a])/(vs[b]-vs[a]);
        cuts.push(Math.round(6*(x+t*(points[b][0]-x)))+' '+Math.round(6*(y+t*(points[b][1]-y))));
      });
      if(cuts.length>=2)d+='M'+cuts[0]+'L'+cuts[1];
      if(cuts.length===4)d+='M'+cuts[2]+'L'+cuts[3];
    }
  }
  return d;
}

export function network(topics,reduce){
  const $=s=>document.querySelector(s),box=$('#germany'),map=$('#map'),region=$('#region'),specialty=$('#specialty');
  map.innerHTML=`<defs>
    <linearGradient id="top" x1="0" x2="1" y1="0" y2=".9">
      <stop stop-color="#528f6a"/><stop offset=".46" stop-color="#2f6852"/><stop offset="1" stop-color="#1b4439"/>
    </linearGradient>
    <clipPath id="country"><path d="${border}"/></clipPath>
  </defs>
  ${[20,16,12,8,4].map(y=>'<path d="'+border+'" transform="translate(0 '+y+')" fill="#113529" stroke="#528958" stroke-width=".85"/>').join('')}
  <path d="${border}" fill="url(#top)" stroke="#bcefb0" stroke-width="1.55"/>
  <path d="${contours()}" clip-path="url(#country)" fill="none" stroke="#c1ffac" stroke-width=".8" opacity=".32"/>
  <g id="links" fill="none" stroke="#e0ffa8" stroke-width="1.5" opacity=".75"></g>`;
  const pins=places.map(([name,x,y],i)=>{
    const b=document.createElement('button');
    b.className='place'+([0,2,4].includes(i)?' west':'');
    b.innerHTML='<span>'+name+'</span>';b.style.left=x/5+'%';b.style.top=y/6.15+'%';
    b.onclick=()=>{region.value=String(i);update()};
    region.add(new Option(name,i));box.append(b);return b;
  });
  topics.forEach((topic,i)=>specialty.add(new Option(topic,i)));
  region.value='3';
  const suffix=['Brutvögel','Biotope','Fledermäuse'];
  const skills=['Ein Büro für Ornithologie erfasst die Brutreviere und dokumentiert ihre Lage.',
    'Ein Team für Vegetationskunde grenzt Lebensräume ab und dokumentiert die Pflanzenarten.',
    'Ein Fachbüro für Fledermausschutz untersucht Flugwege und mögliche Quartiere.'];
  function update(){
    const i=+region.value, f=+specialty.value,[name,x,y]=places[i];
    pins.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    $('#sample-type').textContent='Beispielprojekt · '+name;
    $('#example h3').textContent=suffix[f]+' '+places[i][3+f];
    $('#skill').textContent=skills[f];
    $('#links').innerHTML=places.map(([,a,b],j)=>{
      if(i===j)return '';
      const lift=Math.min(75,Math.hypot(x-a,y-b)*.21);
      return '<path class="route" d="M'+x+' '+y+' Q'+((a+x)/2+lift*.48)+' '+((b+y)/2-lift)+' '+a+' '+b+'"/>';
    }).join('');
  }
  region.onchange=specialty.onchange=update;update();
  box.onpointermove=e=>{
    if(e.pointerType==='touch'||reduce()||e.target.closest('button'))return;
    const bounds=box.getBoundingClientRect();
    box.style.setProperty('--tilt',((e.clientX-bounds.left)/bounds.width-.5)*8+'deg');
  };
  box.onpointerleave=()=>box.style.setProperty('--tilt','0deg');
  return ()=>({place:places[+region.value][0],field:topics[+specialty.value]});
}
