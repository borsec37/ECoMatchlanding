// The rotor turns about a tilted shaft. Project the tapered blade sections and
// their surface normals into the camera plane, then shade with the morning sun.
export function windFarm(section) {
  const canvas = section.querySelector("canvas"), c = canvas.getContext("2d");
  const layer = section.querySelector(".world"), field = section.querySelector(".field");
  const wood = section.querySelector(".wood");
  const {sin,cos,PI,max,min} = Math;
  let sx,sy,sc,units,farms,widthPx,heightPx;
  let night=false;
  function fit() {
    const w=section.clientWidth, h=section.clientHeight;
    widthPx=w;heightPx=h;
    const mobile=matchMedia("(max-width:740px),(max-aspect-ratio:4/5)").matches;
    const width=max(w,h*1672/941), height=width*941/1672;
    const offsetX=max(w-width,min(0,w*(mobile?.525:.79)-width*(mobile?1396:1352)/1672));
    const offsetY=-(height-h)*.48;
    Object.assign(layer.style,{width:width+"px",height:height+"px",left:offsetX+"px",top:offsetY+"px"});
    units=width/1672;
    const dpr=min(window.devicePixelRatio || 1,2);
    sx=offsetX;sy=offsetY;sc=units;
    // Keep the drawing buffer the size of the visible window on narrow screens.
    canvas.width=w*dpr;canvas.height=h*dpr;
    Object.assign(canvas.style,{width:w+"px",height:h+"px",left:-sx+"px",top:-sy+"px"});
    c.setTransform(dpr*sc,0,0,dpr*sc,sx*dpr,sy*dpr);
    const tiny=mobile && w/h<.64;
    farms=mobile
      ? [[1210,487,110,.38,.54],[1574,466,131,1.9,.63],[1396,502,tiny?218:240,.2,.96]]
      : [[959,377,63,.85,.39],[1050,390,76,2.1,.43],[1134,494,141,.06,.65],
         [1571,483,157,.9,.75],[1352,660,Math.min(348,(660+sy/sc-h*.137/sc)/1.605),.39,1]];
    const place=(el,x,y)=>{
      el.style.setProperty("--x", Math.min(w-50,Math.max(46,sx+sc*x))+"px");
      el.style.setProperty("--y", (sy+sc*y)+"px");
    };
    if(mobile){
      const top=section.querySelector('h1').getBoundingClientRect().top-section.getBoundingClientRect().top;
      place(field,1396+min(92,w*.19/sc),min(455,(top-42-sy)/sc));
    }
    else place(field,1408,633);
    place(wood,1106,695);
    if(!mobile)wood.style.visibility=(sx+sc*1106<w*.52 || sy+sc*695>h-110)?"hidden":"";
  }
  function poly(pts,color) {
    c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
    c.closePath();c.fill();
  }
  function ellipse(x,y,rx,ry,col,rotation=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,2*PI);c.fill();
  }
  const shape=[[.014,.009,.006],[.058,.009,.008],[.104,.022,.009],[.16,.024,.009],[.35,.014,.008],[.52,.005,.006],[.62,-.003,.005],[.637,-.006,.007]];
  function rotor(a,yaw){
    const twist=-.055, co=cos(a),si=sin(a), cy=cos(yaw),sy=sin(yaw);
    function project(rad,side,depth){
      const x=co*side+rad*si,y=si*side-rad*co;
      const z=depth*cos(twist)-y*sin(twist);
      const ratio=1/(1+(z*cy+x*sy)*.072);
      return [(x*cy-z*sy)*ratio,(y*cos(twist)+depth*sin(twist))*ratio];
    }
    const edge=[],ridge=[],back=[];
    for(const [r,w,t] of shape){
      edge.push(project(r,-w,-.007*r));
      ridge.push(project(r,(t-w)*.4,+.004-.007*r));
      back.push(project(r,t,-.007*r));
    }
    const shade=(scale)=>{
      const light=.5+.5*(.84*co-.38*si)*scale;
      return 'rgb('+[153+light*99,162+light*79,163+light*58].join(',')+')';
    };
    poly([...edge,...back.slice().reverse()],shade(.82));
    poly([...edge,...ridge.slice().reverse()],shade(-.63));
    poly([...ridge,...back.slice().reverse()],shade(1.13));
  }
  function turbine(x,y,h,a,alpha,t) {
    c.save();c.globalAlpha=alpha*(night?.42:1);c.translate(x,y);c.scale(h,h);
    const yaw=.57+.07*sin(t*.31+a);
    const shadow=c.createLinearGradient(-.36,.055,0,0);
    shadow.addColorStop(0,'#121d1c00');shadow.addColorStop(1,'#0a1e1b70');
    poly([[.019,.005],[-.37,.074],[-.39,.06],[-.02,-.006]],shadow);
    ellipse(0,0,.047,.009,'#273d275f');ellipse(0,0,.029,.005,'#2028228e');
    const g=c.createLinearGradient(-.017,0,.017,0);
    [[0,'#7c898c'],[.18,'#8a9498'],[.46,'#abb2b2'],[.77,'#ede1c5'],[1,'#fff5dc']].forEach(s=>g.addColorStop(...s));
    poly([[-.020,0],[-.013,-1],[.012,-1],[.020,0]],g);
    const under=c.createLinearGradient(0,-.12,0,.003);
    under.addColorStop(0,'#333a2f00');under.addColorStop(.79,'#47513b77');under.addColorStop(1,'#334431d0');
    poly([[-.02,0],[-.019,-.12],[.019,-.12],[.02,0]],under);
    c.translate(0,-1);
    const generator=c.createLinearGradient(0,-.021,0,.019);
    generator.addColorStop(0,'#fff5db');generator.addColorStop(.4,'#eee2c9');generator.addColorStop(.84,'#a2aab0');generator.addColorStop(1,'#687980');
    c.fillStyle=generator;c.beginPath();c.roundRect(-.021,-.021,.067,.041,.013);c.fill();
    c.translate(-.021,-.003);
    const angle=a+.505*t;
    for(let k=0;k<3;k++)rotor(angle+k*2*PI/3,yaw);
    const hub=c.createRadialGradient(.008,-.009,.003,0,0,.023);
    hub.addColorStop(0,'#fff3d4');hub.addColorStop(.58,'#b5b8b2');hub.addColorStop(1,'#75828b');
    ellipse(0,0,.021,.022,hub);
    if(night){
      c.globalAlpha=alpha*(.58+.35*cos(t*3));
      ellipse(.033,-.023,.006,.006,'#ff7468');
    }
    c.restore();
  }
  function flock(t) {
    for(let i=0;i<7;i++){
      const n=(t*.031+.19)%1;
      const x=790+900*n+16*i, y=225+28*sin(n*6+i*.35)+12*sin(i*7)+i*2;
      const wing=sin(t*4.3+i*8)*2.1+1.5;
      c.save();c.translate(x,y);c.scale(.7+.24*sin(i),.7+.24*sin(i));c.rotate(.14*sin(i*.5+t*.8));
      c.globalAlpha=min(1,n*6,(1-n)*6)*.8;
      c.fillStyle='#213027';c.beginPath();c.moveTo(-7,-wing);c.quadraticCurveTo(-3,-wing-2,0,-.35);c.quadraticCurveTo(3,-wing-2,7,-wing);c.quadraticCurveTo(3,-wing-.45,0,1.4);c.quadraticCurveTo(-3,-wing-.45,-7,-wing);c.fill();c.restore();
    }
  }
  function sky(t){
    const w=widthPx/sc,h=heightPx/sc;
    c.save();c.translate(-sx/sc,-sy/sc);
    if(night){
      for(let i=1;i<=116;i++){
        c.globalAlpha=(.46+.33*sin(t+i*4));
        ellipse(((i*19.4461)%1)*w,((i*3.14421)%1)*h*.29,.9,.9,'#def7ff');
      }
      const x=w*.635,y=h*.177,r=min(25,w*.027);
      const glow=c.createRadialGradient(x,y,0,x,y,4*r);
      glow.addColorStop(0,'#daf5ff65');glow.addColorStop(1,'#daffff00');
      c.globalAlpha=1;ellipse(x,y,4*r,4*r,glow);
      c.fillStyle='#fffae4';c.beginPath();c.arc(x,y,r,-.55,PI*1.52);
      c.bezierCurveTo(x-.16*r,y+.02*r,x+.41*r,y+.09*r,x+.85*r,y-.53*r);c.fill();
    }else if(document.body.dataset.time==='morgen'){
      for(let i=0;i<6;i++){
        const x=w*(.19*i+.05*sin(.13*t+i)),y=h*(.41+.024*cos(i*7+t*.2));
        c.save();c.translate(x,y);c.scale(1,.15);
        const mist=c.createRadialGradient(0,0,0,0,0,w*.25);
        mist.addColorStop(0,'#e8f2f833');mist.addColorStop(1,'#e0f7ff00');
        ellipse(0,0,w*.25,w*.25,mist);c.restore();
      }
    }
    c.restore();
  }
  function bats(t){
    for(let i=0;i<4;i++){
      const n=(t*.055+.27+i*.019)%1;
      const x=795+960*n,y=225+48*sin(6*n+3*i)+12*cos(t*3+i*8);
      c.save();c.translate(x,y);c.scale(1,.48+.58*cos(17*t+i*3));
      c.fillStyle='#07101c';c.beginPath();c.moveTo(-11,-5);
      c.quadraticCurveTo(-3,-8,0,0);c.quadraticCurveTo(3,-8,11,-5);
      c.quadraticCurveTo(6,-4,7,3);c.quadraticCurveTo(3,-1,0,5);
      c.quadraticCurveTo(-3,-1,-7,3);c.quadraticCurveTo(-6,-4,-11,-5);c.fill();c.restore();
    }
  }
  return {fit,draw(t,travel=0){
    c.clearRect(-sx/sc-1,-sy/sc-1,canvas.width/sc+2,canvas.height/sc+2);
    night=document.body.dataset.time==='nacht';
    sky(t);
    for(const [x,y,h,a,alpha] of farms){
      const offset=travel*h*h/430;
      turbine(x+offset*.55,y+offset*.5,h*(1+travel*.35*h/350),a,alpha,t);
    }
    if(night)bats(t);else flock(t);
  }};
}
