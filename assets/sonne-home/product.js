// Product turntable. The compact meshes are the same ones used for part inspection.
(async () => {
  'use strict';
  const panel=document.querySelector('.product-stage');
  const canvas=panel.querySelector('canvas');
  const controls=panel.querySelector('.orbit-controls');
  const id=panel.dataset.device;
  const current=panel.querySelector('.families [aria-current]');
  if(current)current.parentNode.scrollLeft=Math.max(0,current.offsetLeft-innerWidth/2);
  const resetAngles={
    glasses:[-.43,.23],locket:[-.39,.31],earphones:[1.16,.26],beanie:[-.46,.16],view:[.51,.2],dock:[-.62,.77]
  };
  const prefers=matchMedia('(prefers-reduced-motion:reduce)');
  const paused=()=>prefers.matches || document.documentElement.classList.contains('paused');
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl||!window.DecompressionStream)return;
  const vertex=`
    attribute vec3 position,normal;
    uniform vec3 center,move;
    uniform vec2 ratio,rotation;
    uniform float zoom;
    varying vec3 N,P;
    vec3 turn(vec3 p){
      vec2 c=cos(rotation),s=sin(rotation);
      vec3 q=vec3(p.x*c.x+p.z*s.x,p.y,p.z*c.x-p.x*s.x);
      return vec3(q.x,q.y*c.y-q.z*s.y,q.z*c.y+q.y*s.y);
    }
    void main(){
      N=turn(normal);P=turn(position-center+move)*zoom;
      gl_Position=vec4(P.xy*ratio,-P.z*.21,1.-P.z*.08);
    }`;
  const fragment=`
    precision highp float;
    varying vec3 N,P;
    uniform vec4 albedo;
    uniform float textile;
    void main(){
      vec3 n=normalize(N); if(n.z<0.) n=-n;
      vec3 r=reflect(normalize(vec3(P.xy*.18,-1.)),n);
      float key=max(0.,dot(n,normalize(vec3(-.6,1.,.5))));
      float rim=pow(1.-abs(n.z),2.9);
      float upper=smoothstep(.65,.97,r.y);
      float soft=pow(max(0.,dot(r,normalize(vec3(-.8,.65,.52)))),14.);
      float strip=pow(max(0.,dot(r,normalize(vec3(1.,.3,-.3)))),28.);
      vec3 c=albedo.rgb*(.34+key*1.14+upper*.6);
      c+=vec3(.76,.86,1.)*(.36*rim+.18*upper+soft*.6);
      c+=vec3(1.,.87,.71)*strip*.8;
      float knit=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54);
      c+=(knit-.5)*(.009+.065*textile);
      gl_FragColor=vec4(c,albedo.a<.99?.20+rim*.32:1.);
    }`;
  function shader(type,src){
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Shader unavailable');
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  const uniforms={};
  for(const name of ['center','ratio','rotation','zoom','move','albedo','textile'])uniforms[name]=gl.getUniformLocation(program,name);
  const attr=['position','normal'].map(name=>gl.getAttribLocation(program,name));
  attr.forEach(i=>gl.enableVertexAttribArray(i));
  const res=await fetch('/assets/engineering/'+id+'.mesh');
  if(!res.ok)return;
  const raw=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(raw).getUint32(0,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)));
  let offset=4+n;
  function take(T,count){
    const a=new T(raw.slice(offset,offset+count*T.BYTES_PER_ELEMENT));offset+=a.byteLength;return a;
  }
  function buffer(a,target=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,a,gl.STATIC_DRAW);return b;
  }
  const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
  const parts=meta.map(([name,color,count,size],i)=>{
    const p=take(Int16Array,3*count),center=[0,0,0];
    p.forEach((x,j)=>{
      const k=j%3;min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);center[k]+=x/count;
    });
    return {name,i,color,center,p:buffer(p),n:buffer(take(Int8Array,3*count)),t:buffer(take(Uint16Array,size),gl.ELEMENT_ARRAY_BUFFER),size};
  }).sort((a,b)=>b.color[3]-a.color[3]);
  const center=min.map((x,i)=>(x+max[i])/2);
  const extent=max.map((x,i)=>x-min[i]);
  gl.uniform3fv(uniforms.center,center);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let [yaw,pitch]=resetAngles[id],goal=yaw,target=pitch,split=0,open=false,drag=null,scheduled=false;
  let start=performance.now(),progress=0;
  const initial=paused()?0:1;
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
  function draw(now){
    scheduled=false;
    const quiet=paused(),speed=quiet?1:.19;
    yaw+=(goal-yaw)*speed;pitch+=(target-pitch)*speed;split+=((open?1:0)-split)*speed;
    const entrance=quiet?0:initial*Math.pow(1-Math.min(1,(now-start)/1350),4);
    const scale=Math.min(2,devicePixelRatio,1700/Math.max(canvas.clientWidth,1));
    const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
    if(width<2||height<2)return;
    if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
    gl.clearColor(0,0,0,1);gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(uniforms.rotation,yaw+entrance*.77+progress*.72,pitch+entrance*.18+progress*.17);
    const diameter=Math.max(...extent),span=['glasses','view'].includes(id)?1.19:1.03;
    const radius=Math.min(width,height*span);
    gl.uniform2f(uniforms.ratio,radius/width,radius/height);
    gl.uniform1f(uniforms.zoom,1.45/diameter*(1-split*.27)*(1-.10*entrance));
    for(const part of parts){
      const {i,p,n,t,color}=part;
      // Show the wrist carrier alone. The mount inspector includes the other adapters.
      if(id==='locket' && i>=27)continue;
      let move=part.center.map((x,j)=>(x-center[j])*.7);
      if(id==='earphones')move=[0,0,diameter*([0,1,2].includes(i)?.26:[5,6].includes(i)?-.4:-.11)];
      if(id==='beanie')move=[0,diameter*(i===0?.39:i<4?-.35:0),0];
      if(id==='locket')move=[move[0]*.6,diameter*(i<8?(.35-i*.09):-.22),move[2]*.68];
      gl.uniform3fv(uniforms.move,move.map(v=>v*split));
      gl.uniform4fv(uniforms.albedo,id==='locket' && i===17?[1,.41,.22,1]:color);gl.uniform1f(uniforms.textile,id==='beanie'&&i<2?1:0);
      gl.depthMask(color[3]>=.99);
      gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.vertexAttribPointer(attr[0],3,gl.SHORT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.vertexAttribPointer(attr[1],3,gl.BYTE,true,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,t);gl.drawElements(gl.TRIANGLES,part.size,gl.UNSIGNED_SHORT,0);
    }
    gl.depthMask(true);
    if(Math.abs(yaw-goal)+Math.abs(pitch-target)+Math.abs(split-Number(open))+entrance>.001)schedule();
  }
  const button=controls.querySelector('[data-explode]');
  function setOpen(v){open=v;button.setAttribute('aria-pressed',String(v));button.textContent=v?'Assemble':'Separate parts';schedule()}
  button.onclick=()=>setOpen(!open);
  controls.querySelector('[data-reset]').onclick=()=>{[goal,target]=resetAngles[id];setOpen(false)};
  controls.querySelector('[data-turn]').onclick=()=>{goal+=Math.PI/2;schedule()};
  canvas.onpointerdown=e=>{if(e.button!==0)return;drag=e;canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag||drag.pointerId!==e.pointerId)return;
    goal+=(e.clientX-drag.clientX)*.012;target+=(e.clientY-drag.clientY)*.009;drag=e;schedule();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;e.preventDefault();
    goal+=e.key==='ArrowRight'?.22:e.key==='ArrowLeft'?-.22:0;
    target+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0;schedule();
  };
  const scroll=()=>{const r=panel.getBoundingClientRect();progress=paused()?0:Math.min(1,Math.max(0,-r.top/Math.max(1,r.height)));if(r.bottom>0)schedule()};
  new MutationObserver(scroll).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  addEventListener('scroll',scroll,{passive:true});
  new ResizeObserver(scroll).observe(canvas);
  canvas.addEventListener('webglcontextlost',()=>{panel.classList.remove('ready');controls.hidden=true});
  controls.hidden=false;panel.classList.add('ready');canvas.tabIndex=0;scroll();
})().catch(()=>{ /* The static product plate and mechanical viewer work without WebGL. */ });