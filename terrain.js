// A small orthographic landscape built from triangle meshes, in metres relative
// to the half-width of the tile. The same geometry drives both rendering paths.
const {sin,cos,PI,abs,max,min,exp,sqrt}=Math;
const tau=2*PI;
const color=(hex,f=1)=>[hex>>16,(hex>>8)&255,hex&255].map(n=>min(n*f,255));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
function landscape(){
  let seed=339815;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let mesh=[];
  const point=(p,c)=>mesh.push(...p,...c);
  function face(a,b,c,hex,k=1,shade=true){
    if(shade){
      const [x,y,z]=sub(b,a),[u,v,w]=sub(c,a);
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
      const len=Math.hypot(nx,ny,nz)||1;
      k*=.8+.28*(.45*nx+.83*ny+.32*nz)/len;
    }
    const col=color(hex,k);point(a,col);point(b,col);point(c,col);
  }
  function quad(a,b,c,d,hex,k=1,lit=true){face(a,b,d,hex,k,lit);face(b,c,d,hex,k,lit)}
  function tube(x,y,z,r0,r1,h,hex,n=8){
    const p=(a,r,up)=>[x+cos(a)*r,y+up,z+sin(a)*r];
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      quad(p(a,r0,0),p(a,r1,h),p(b,r1,h),p(b,r0,0),hex);
      if(r1)face([x,y+h,z],p(b,r1,h),p(a,r1,h),hex);
    }
  }
  function rock(x,y,z,r,h,hex,n=6){
    const randAngle=rand()*tau;
    let last;
    for(const [dy,s,t] of [[-.5,.48,0],[-.23,.94,.33],[.19,1,0],[.45,.54,.38],[.53,0,.1]]){
      const row=[];
      for(let i=0;i<=n;i++){
        const a=tau*i/n+t+randAngle;
        row.push([x+r*s*cos(a),y+dy*h,z+r*s*sin(a)]);
        if(i&&last)quad(last[i-1],row[i-1],row[i],last[i],hex);
      }
      last=row;
    }
  }
  const river=x=>.31+.155*sin(x*3.86)+.08*cos(4.3*x+.6);
  const road=x=>-.32+.2*cos(x*3.9-1);
  function level(x,z){
    const d=abs(z-river(x));
    const hills=.055+.21*exp(-((x+.4)**2+(z+.73)**2)*3)+.118*exp(-((x-.72)**2+(z+.51)**2)*4)
      +.09*exp(-((x-.48)**2+(z-1.09)**2)*6)+.012*sin(8*x-5*z)+.011*sin(7*x+9*z);
    return min(hills,.016+max(0,d-.108)*.61);
  }
  function height(x,z){
    // Features sit on the same piecewise terrain as the grass.
    return level(x,z);
  }
  const side=64;
  let previous,outline=[[],[],[],[]];
  const surf=(x,z)=>[x,level(x,z),z];
  for(let i=0;i<=side;i++){
    let row=[];
    for(let j=0;j<=side;j++){
      const s=2*j/side-1, r=i/side;
      const t=r*2-1;
      const corner=max(0,abs(s)+abs(t)-1.9);
      let x=s-Math.sign(s)*corner*.4;
      const mid=river(x), rev=t<0?1:-1;
      let z=mid+(t<0?(mid+1)*t:(1-mid)*t);
      if(abs(t)<=.125)z=mid+t*.86;
      else z=mid+(t<0?-1:1)*(.1075+(abs(t)-.125)/.875*(1+rev*mid-.1075));
      z-=Math.sign(t)*corner*.4;
      const y=abs(t)<=.125?.019:level(x,z);
      const p=[x,y,z];row.push(p);
      if(i===0)outline[0].push(p);if(j===side)outline[1].push(p);
      if(i===side)outline[2].unshift(p);if(j===0)outline[3].unshift(p);
      if(i&&j){
        const water=i>28&&i<=36;
        const shore=i===28||i===37;
        const meadow=sin(5*x+3*z)+cos(7*z+1.5*x)+.5*sin(9*x-10*z);
        const hue=water?(i===29||i===36?0x56d1cd:0x30bcc7):
          shore?0xdacf89:(meadow<-.58?0x88bd45:meadow>.61?0xb5d85b:0x9aca4f);
        const f=.975+.05*rand()+(water?.02:.025*meadow);
        quad(previous[j-1],row[j-1],p,previous[j],hue,f);
      }
    }
    previous=row;
  }
  for(const path of outline){
    for(let i=1;i<path.length;i++){
      const at=(p,h)=>[p[0],h,p[2]];
      const x=path[i-1],u=path[i],water=x[1]===.019&&u[1]===.019;
      let a=x,b=u;
      for(const [bottom,hue] of [[-.018,water?0x2d99b6:0x83a948],[-.093,0x966d45],[-.17,0xc49861],[-.28,0x996c49],[-.302,0x6a513e]]){
        let av=bottom,bv=bottom;
        if(bottom===-.018){av=x[1]-.041;bv=u[1]-.041}
        if(bottom===-.093||bottom===-.17){
          const wave=v=>.017*sin(4*v[0]+5*v[2])+.009*sin(12*v[0]-9*v[2]);
          av+=wave(x);bv+=wave(u);
        }
        const d=at(x,av),e=at(u,bv);
        quad(a,b,e,d,hue,.95+rand()*.05);a=d;b=e;
      }
    }
  }
  // The footpath and roof facets follow the light direction of the landscape.
  for(let i=0;i<80;i++){
    const x=i/40-1,n=x+.025, P=(a,r)=>[a,level(a,road(a)+r)+.005,road(a)+r];
    quad(P(x,-.027),P(x,.027),P(n,.027),P(n,-.027),0xf0dda0);
  }
  for(let i=0;i<55;i++){
    const x=rand()*1.92-.96,z=river(x)+(rand()-.5)*.177;
    const dx=.008+rand()*.043;
    face([x-dx,.021,z],[x,.021,z+.006],[x+dx,.021,z],0xc0f4e3,1,false);
  }
  function shadow(x,z,rx,rz){
    const pt=(a,b)=>[a,level(a,b)+.004,b];
    const p=a=>pt(x+rx*cos(a),z+rz*sin(a));
    for(let i=0;i<9;i++)face(pt(x,z),p(i*tau/9),p((i+1)*tau/9),0x6a993d,1,false);
  }
  const mills=[[.39,-.40,.815],[-.52,-.65,.57]];
  function pine(x,z,h){
    const y=height(x,z)-.018;
    shadow(x-h*.062,z-.014,h*.225,h*.172);
    tube(x,y,z,h*.046,h*.031,h*.37,0x81482b,5);
    const alt=rand()>.42;
    tube(x,y+h*.21,z,h*.233,0,h*.53,alt?0x197549:0x10614a,7);
    tube(x,y+h*.405,z,h*.195,0,h*.49,alt?0x289751:0x1b8251,7);
    tube(x,y+h*.596,z,h*.148,0,h*.475,alt?0x38ad58:0x2d9750,7);
  }
  function oak(x,z,h){
    const y=height(x,z)-.018;
    shadow(x-.01,z-.022,h*.3,h*.204);
    tube(x,y,z,.014,.008,h*.55,0x785334,6);
    rock(x,y+h*.65,z,h*.306,h*.69,rand()>.4?0x72b932:0x3e9f48);
  }
  const trees=[];
  for(let i=0;i<940;i++){
    const x=rand()*1.90-.95,z=rand()*1.9-.95;
    const grouping=sin(x*4.1-z*2.7+1.2)+cos(z*8.9+x)+.42*cos(x*12.7+2*z);
    if(abs(z-river(x))<.173||abs(z-road(x))<.093||mills.some(([a,b])=>Math.hypot(x-a,z-b)<.18))continue;
    if(x>-.84&&x<-.29&&z>.52&&z<.92)continue;
    if(grouping>.06&&rand()>.065)continue;
    if(trees.some(([a,b])=>(x-a)**2+(z-b)**2<.006))continue;
    trees.push([x,z]);const h=rand()*.18+.115;
    if(rand()>.26)pine(x,z,h);else oak(x,z,h*.88);
  }
  for(let i=0;i<145;i++){
    const x=rand()*1.94-.97,z=rand()*1.94-.97;
    if(abs(z-river(x))<.13||abs(z-road(x))<.04)continue;
    let r=.008+rand()*.022;
    rock(x,level(x,z),z,r,r*1.35,rand()>.73?0xc1bba4:0x73a936,5);
  }
  function cottage(x,z,s){
    const y=level(x,z)+s*.65;
    const P=(u,v,w)=>[x+u*s,y+v*s,z+w*s];
    shadow(x-.02,z-.025,1.3*s,.76*s);
    for(const d of [-1,1]){
      quad(P(-1,-1,.575*d),P(1,-1,.575*d),P(1,0,.575*d),P(-1,0,.575*d),0xfff6d5,d>0?1:.79,false);
      quad(P(d,-1,-.575),P(d,-1,.575),P(d,0,.575),P(d,0,-.575),0xe9dfbd,1,false);
      face(P(d,0,-.575),P(d,0,.575),P(d,.51,0),0xe9dfbd,1,false);
      quad(P(-1.09,-.012,d*.69),P(1.09,-.012,d*.69),P(1.09,.55,0),P(-1.09,.55,0),0xe5663c,d<0?.85:1,false);
      for(const p of [-.67,.43])quad(P(p,-.45,.59*d),P(p+.25,-.45,.59*d),P(p+.25,-.16,.59*d),P(p,-.16,.59*d),0x375261,1,false);
      quad(P(-.16,-.76,.59*d),P(.15,-.76,.59*d),P(.15,-.16,.59*d),P(-.16,-.16,.59*d),0x59432d,1,false);
    }
    tube(x+.62*s,y+.18*s,z,.12*s,.12*s,.52*s,0xf5ebca,4);
  }
  cottage(-.60,.71,.141);cottage(-.37,.66,.085);
  for(const [x,z,h] of mills){
    const y=level(x,z);
    shadow(x-.012,z-.006,.072,.054);
    tube(x,y-.018,z,.044,.044,.036,0xe3e4d8,10);
    tube(x,y,z,.031,.018,h,0xffffff,12);
    rock(x,y+h,z,.047,.067,0xffffff,8);
  }
  const fixed=new Float32Array(mesh);
  const blades=t=>{
    mesh=[];
    for(const [x,z,h] of mills){
      const y=level(x,z)+h;
      const P=(a,r,u,v)=>[x+h*(r*sin(a)+u*cos(a)),y+h*(r*cos(a)-u*sin(a)),z+v];
      for(let j=0;j<3;j++){
        const a=t*.66+j*tau/3+2*x;
        const left=P(a,.15,-.042,.05),right=P(a,.15,.02,.05),tip=P(a,.57,.002,.048);
        quad(P(a,0,-.012,.05),P(a,0,.015,.05),right,left,0xf2f7ff,1,false);
        face(left,right,tip,0xffffff,1,false);
        face(left,tip,P(a,.135,-.013,.064),0xd2ddec,1,false);
        face(P(a,.56,.002,.049),P(a,.506,-.005,.051),P(a,.506,.005,.051),0xf3704b,1,false);
      }
      // A regular octahedral spinner keeps each frame deterministic.
      const base=[x,y,z+.087];
      for(let i=0;i<8;i++)face(base,P(i*tau/8,.041,0,.058),P((i+1)*tau/8,.041,0,.058),0xf9fcff,.86+.13*sin(i),false);
    }
    return new Float32Array(mesh);
  };
  // Intersect the actual ground with horizontal planes for the survey overlay.
  const contourLines=[];
  for(let i=0;i<side*side*36;i+=18){
    const tri=[i,i+6,i+12].map(j=>[fixed[j],fixed[j+1],fixed[j+2]]);
    for(let v=.033;v<.35;v+=.016){
      const segment=[];
      tri.forEach((p,k)=>{
        const q=tri[(k+1)%3];
        if((p[1]>v)===(q[1]>v))return;
        const u=(v-p[1])/(q[1]-p[1]);
        segment.push([p[0]+u*(q[0]-p[0]),v,p[2]+u*(q[2]-p[2])]);
      });
      if(segment.length===2)contourLines.push(segment);
    }
  }
  return {fixed,blades,contourLines,level,river,
    anchors:[[-.68,level(-.68,-.08)+.23,-.08],[.57,level(.57,-.25)+.4,-.25],[.12,.29,.77]]};
}

function webRenderer(gl,fixed){
  const prog=gl.createProgram();
  function shader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog,s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 p, rgb;
    uniform vec4 camera;
    varying vec3 col;
    void main(){
      float x=camera.x*p.x+camera.y*p.z;
      float z=camera.x*p.z-camera.y*p.x;
      float y=camera.z*p.y-camera.w*z;
      float d=camera.z*z+camera.w*p.y;
      gl_Position=vec4(x/1.49,(y-.305)/1.355,-d/3.,1.);
      col=rgb/255.;
    }`);
  shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 col; void main(){gl_FragColor=vec4(col,1.);}');
  gl.linkProgram(prog);gl.useProgram(prog);
  const pos=gl.getAttribLocation(prog,'p'),rgb=gl.getAttribLocation(prog,'rgb'),camera=gl.getUniformLocation(prog,'camera');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(rgb);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  const env=gl.createBuffer(),fan=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,env);gl.bufferData(gl.ARRAY_BUFFER,fixed,gl.STATIC_DRAW);
  function draw(buffer,count){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(rgb,3,gl.FLOAT,false,24,12);
    gl.drawArrays(gl.TRIANGLES,0,count/6);
  }
  return (pose,rotors)=>{
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform4fv(camera,pose);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw(env,fixed.length);
    gl.bindBuffer(gl.ARRAY_BUFFER,fan);gl.bufferData(gl.ARRAY_BUFFER,rotors,gl.DYNAMIC_DRAW);
    draw(fan,rotors.length);
  };
}

// A software depth buffer keeps the model interactive on devices without WebGL.
function software(canvas,fixed){
  const ctx=canvas.getContext('2d');
  let frame,pixels,depth;
  return ([c,s,up,tilt],blades)=>{
    const w=canvas.width,h=canvas.height;
    if(!frame||frame.width!==w||frame.height!==h){
      frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(w*h);
    }
    pixels.fill(0);depth.fill(-10);
    const x=[0,0,0],y=[0,0,0],d=[0,0,0];
    for(const arr of [fixed,blades]) for(let i=0;i<arr.length;i+=18){
      for(let k=0;k<3;k++){
        const j=i+k*6,z=c*arr[j+2]-s*arr[j];
        x[k]=w*(.5+(c*arr[j]+s*arr[j+2])/2.98);
        y[k]=h*(.5-(up*arr[j+1]-tilt*z-.305)/2.71);
        d[k]=up*z+tilt*arr[j+1];
      }
      const a=x[1]-x[0],b=y[1]-y[0],e=x[2]-x[0],f=y[2]-y[0],det=a*f-b*e;
      if(abs(det)<.001)continue;
      const ink=0xff000000|(arr[i+5]<<16)|(arr[i+4]<<8)|(arr[i+3]|0);
      const x0=max(0,Math.ceil(min(x[0],x[1],x[2]))),x1=min(w-1,max(x[0],x[1],x[2]));
      const y0=max(0,Math.ceil(min(y[0],y[1],y[2]))),y1=min(h-1,max(y[0],y[1],y[2]));
      for(let r=y0;r<=y1;r++)for(let q=x0;q<=x1;q++){
        const u=((q-x[0])*f-(r-y[0])*e)/det,v=((r-y[0])*a-(q-x[0])*b)/det;
        if(u<0||v<0||u+v>1)continue;
        const z=d[0]+u*(d[1]-d[0])+v*(d[2]-d[0]),id=r*w+q;
        if(z>=depth[id]){depth[id]=z;pixels[id]=ink}
      }
    }
    ctx.putImageData(frame,0,0);
  };
}
function overlay(canvas,scene) {
  const ctx=canvas.getContext('2d');
  const outline=[];
  for(let i=0;i<4;i++)for(let j=0;j<52;j++){
    const a=2*j/52-1,x=[a,1,-a,-1][i],z=[-1,a,1,-a][i];
    outline.push([x,scene.level(x,z),z]);
  }
  const lines=[];
  for(let j=-1;j<=1;j+=.125){
    const r=[],s=[];
    for(let i=-1;i<=1;i+=.0625){
      r.push([j,scene.level(j,i),i]);s.push([i,scene.level(i,j),j]);
    }
    lines.push(r,s);
  }
  const habitat=scene.anchors.map(([x,_,z],index)=>{
    const points=[];
    for(let i=0;i<36;i++){
      const v=i*tau/36, r=.37+.045*sin(v*3+index)+.03*cos(v*5);
      const a=max(-.99,min(.99,x+r*cos(v))),b=max(-.99,min(.99,z+.8*r*sin(v)));
      points.push([a,scene.level(a,b),b]);
    }
    return points;
  });
  const course=[];
  for(let i=0;i<=60;i++){
    const x=i/30-1;
    course.push([x,.019,scene.river(x)]);
  }
  return function drawSheet(project){
    const w=canvas.width,h=canvas.height;
    const at=p=>{const [x,y]=project(p);return [x*w,y*h]};
    const path=ps=>{
      ctx.moveTo(...at(ps[0]));
      for(let j=1;j<ps.length;j++)ctx.lineTo(...at(ps[j]));
    };
    ctx.clearRect(0,0,w,h);
    ctx.save();ctx.beginPath();path(outline);ctx.closePath();
    ctx.fillStyle='#062d28ed';ctx.fill();ctx.clip();
    ctx.beginPath();lines.forEach(path);
    ctx.strokeStyle='#7cecca55';ctx.lineWidth=w*.0011;ctx.stroke();
    ctx.beginPath();scene.contourLines.forEach(path);
    ctx.strokeStyle='#c2fb9fc7';ctx.lineWidth=w*.0014;ctx.stroke();
    ctx.beginPath();path(course);ctx.strokeStyle='#62d8ef88';ctx.lineWidth=w*.03;ctx.stroke();
    ctx.lineWidth=w*.0028;ctx.setLineDash([.009*w,.006*w]);
    for(const points of habitat){
      ctx.beginPath();path(points);ctx.closePath();ctx.fillStyle='#e7ff651e';ctx.fill();
      ctx.strokeStyle='#f6fd7e';ctx.stroke();
    }
    ctx.restore();
  };
}

export function terrain(section,repaint){
  const canvas=section.querySelector('#island'),ink=section.querySelector('#survey-ink');
  const points=section.querySelectorAll('.spot'),box=section.querySelector('.model');
  const scene=landscape(),gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  const render=gl?webRenderer(gl,scene.fixed):software(canvas,scene.fixed);
  const sheet=overlay(ink,scene);
  let yaw=.62,start=null,mode='scan',free=false;
  let cx=.54,cy=.56;
  function lens(x,y){
    cx=max(.09,min(.91,x));cy=max(.13,min(.89,y));
    box.style.setProperty('--cx',cx*100+'%');box.style.setProperty('--cy',cy*100+'%');
  }
  function move(e){
    const rect=canvas.getBoundingClientRect();
    free=true;lens((e.clientX-rect.x)/rect.width,(e.clientY-rect.y)/rect.height);
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    start={x:e.clientX,angle:yaw};canvas.setPointerCapture(e.pointerId);
    if(mode==='scan')move(e);
  };
  canvas.onpointermove=e=>{
    if(!e.isPrimary)return;
    if(mode==='scan'){move(e);return}
    if(!start)return;
    yaw=start.angle+(e.clientX-start.x)*5/canvas.clientWidth;repaint();
  };
  canvas.onlostpointercapture=()=>{start=null};
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
    if(e.shiftKey||mode==='turn'){yaw+=(dx+dy)*.17;repaint()}
    else {free=true;lens(cx+dx*.06,cy+dy*.06)}
  };
  return {
    tool(value){
      mode=value;box.dataset.tool=mode;start=null;free=false;repaint();
    },
    focus(i){
      const marker=Array.from(points).find(el=>+el.dataset.area===i);
      const tx=parseFloat(marker.style.getPropertyValue('--x'))/100;
      const ty=parseFloat(marker.style.getPropertyValue('--y'))/100;
      if(Number.isFinite(tx)){free=true;lens(tx+(tx>.5?-.08:.08),ty+.077)}
    },
    fit(){
      const w=canvas.clientWidth;
      canvas.width=ink.width=min(gl?1750:900,Math.round(w*min(devicePixelRatio*1.35,2.4)));
      canvas.height=ink.height=Math.round(canvas.width/1.1);
    },
    draw(t,approach=0){
      const a=yaw+.09*sin(t*.4)-approach*.77,c=cos(a),s=sin(a),up=cos(.49),tilt=sin(.49);
      const project=([x,y,z])=>[.5+(c*x+s*z)/2.98,.5-(up*y-tilt*(c*z-s*x)-.305)/2.71];
      render([c,s,up,tilt],scene.blades(t));
      if(mode==='scan')sheet(project);
      if(!free)lens(.52+.087*sin(t*.52)+.17*approach,.56+.057*cos(t*.57));
      const coords=scene.anchors.map(project);
      for(let i=0;i<coords.length;i++)for(let j=0;j<i;j++){
        const a=coords[i],b=coords[j];
        if(Math.hypot(a[0]-b[0],a[1]-b[1])<.17){
          const sign=a[1]<b[1]?-1:1;
          a[1]+=.092*sign;b[1]-=.092*sign;
        }
      }
      points.forEach((p,i)=>{
        p.style.setProperty('--x',coords[i][0]*100+'%');p.style.setProperty('--y',coords[i][1]*100+'%');
      });
    }
  };
}
