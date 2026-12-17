/* Orthographic concept model. Each assembly is built from small solid meshes. */
(() => {
  const surface = document.querySelector("#rover-model");
  const gl = surface.getContext("webgl", { alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return;
  const vert = `
    attribute vec3 pos, color;
    uniform vec2 orbit, scale;
    varying lowp vec3 tint;
    void main() {
      float s=sin(orbit.x), c=cos(orbit.x), t=sin(orbit.y), u=cos(orbit.y);
      float depth=pos.x*s+pos.y*c;
      vec2 screen=vec2(pos.x*c-pos.y*s,(pos.z-1.85)*u-depth*t);
      gl_Position=vec4(screen*scale,-(depth*u+(pos.z-1.85)*t)*.065,1.);
      tint=color;
    }`;
  const frag = 'precision mediump float; varying lowp vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}';
  function shader(type, source) {
    const value = gl.createShader(type);
    gl.shaderSource(value, source);
    gl.compileShader(value);
    return value;
  }
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vert));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [attribute, offset] of [["pos", 0], ["color", 12]]) {
    const at = gl.getAttribLocation(program, attribute);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at,3,gl.FLOAT,false,24,offset);
  }
  const orbit = gl.getUniformLocation(program,"orbit");
  const scale = gl.getUniformLocation(program,"scale");
  gl.enable(gl.DEPTH_TEST);
  const add = (a,b) => a.map((v,i)=>v+b[i]);
  const sub = (a,b) => a.map((v,i)=>v-b[i]);
  const mul = (a,k) => a.map(v=>v*k);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = a => mul(a,1/(Math.hypot(...a)||1));
  const vertices=[];
  function face(points,hex) {
    const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    const light=.73+.26*n[2]-.14*n[1]+.15*n[0];
    const rgb=[16,8,0].map(bit=>((hex>>bit)&255)*light/255);
    for(let i=1;i<points.length-1;i++) for(const p of [points[0],points[i],points[i+1]]) vertices.push(...p,...rgb);
  }
  function box(x,y,z,w,l,h,color) {
    const corners=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>[x+a*w,y+b*l,z]);
    const top=corners.map(p=>add(p,[0,0,h]));
    face(top,color);face([...corners].reverse(),color);
    for(let i=0;i<4;i++){const j=(i+1)%4;face([corners[i],corners[j],top[j],top[i]],color);}
  }
  function tube(a,b,r,color,segments=16,rEnd=r,phase=0) {
    const axis=unit(sub(b,a));
    const u=unit(cross(axis,Math.abs(axis[2])>.9?[0,1,0]:[0,0,1]));
    const v=cross(axis,u);
    const ring=(center,radius)=>Array.from({length:segments},(_,i)=>{
      const angle=(i/segments)*2*Math.PI+phase;
      return add(center,add(mul(u,radius*Math.cos(angle)),mul(v,radius*Math.sin(angle))));
    });
    const start=ring(a,r),end=ring(b,rEnd);
    face([...start].reverse(),color);face(end,color);
    for(let i=0;i<segments;i++){const j=(i+1)%segments;face([start[i],start[j],end[j],end[i]],color);}
  }
  const ink=0x33384a, steel=0x708598, alloy=0xc7d5dc, ivory=0xe1dcfb, orange=0x9580ec, rubber=0x282938;
  function wheel(side,y) {
    const x=side*1.31,z=.59, end=x+side*.36;
    const p=(X,Y=y,Z=z)=>[X,Y,Z];
    tube(p(x-side*.1),p(end),.58,rubber,28);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      const point=(X,angle,r)=>[X,y+Math.cos(angle)*r,z+Math.sin(angle)*r];
      face([point(x-side*.1,a,.604),point(end,a+.06,.604),point(end,a+.17,.604),point(x-side*.1,a+.11,.604)],0x4d5962);
    }
    tube(p(end),p(end+side*.045),.40,steel,24);
    tube(p(end+side*.046),p(end+side*.065),.31,ink,24);
    tube(p(end+side*.066),p(end+side*.09),.16,orange,8);
    for(let i=0;i<6;i++){
      const a=Math.PI*i/3;
      const Y=y+Math.cos(a)*.249,Z=z+Math.sin(a)*.249;
      tube(p(end+side*.067,Y,Z),p(end+side*.09,Y,Z),.036,alloy,6);
    }
  }
  function build(stage) {
    vertices.length=0;
    box(-1.22,-1.89,.47,2.44,3.78,.5,ink);
    box(-1.3,-2.02,.92,2.6,4.04,.10,steel);
    box(-1.28,-1.99,1.02,2.56,3.98,.20,orange);
    box(-1.21,-1.90,1.22,2.42,3.8,.09,ivory);
    for(const side of [-1,1]) {
      for(const y of [-1.30,1.30])wheel(side,y);
      box(side*1.16-.05,-1.73,1.32,.1,3.46,.055,steel);
      for(const y of [-1.66,-.9,0,.9,1.66])tube([side*.99,y,1.30],[side*.99,y,1.35],.065,ink,6);
    }
    for(const end of [-1,1]) {
      box(-1.00,end*2.03-.06,.72,2,.12,.19,steel);
      for(const x of [-.91,.72])box(x,end*1.994-.025,1.06,.19,.05,.095,0xffe9ad);
    }
    // Finned compute housing, connectors and bundled leads
    box(-.91,.43,1.30,1.45,1.04,.40,ink);
    for(let i=0;i<10;i++)box(-.84+i*.138,.48,1.69,.065,.93,.105,alloy);
    for(let i=0;i<3;i++)box(-.79+i*.40,1.46,1.37,.29,.08,.18,steel);
    box(.68,.4,1.32,.30,1.12,.30,steel);
    for(const x of [.68,.8,.92])tube([x,.47,1.56],[x,-.47,1.37],.034,orange,8);
    // Camera mast and lens
    box(-.93,1.48,1.31,.34,.30,.16,steel);
    box(-.86,1.53,1.46,.18,.18,.94,alloy);
    box(-1.01,1.42,2.35,.60,.39,.35,ink);
    tube([-.73,1.41,2.52],[-.73,1.33,2.52],.131,steel);
    tube([-.73,1.32,2.52],[-.73,1.30,2.52],.095,0x76d7e6);
    // Robot arm with parallel cheeks, pivot bolts and a two-finger gripper
    const base=[.02,-.52,1.49], shoulder=[.02,-.52,1.77], elbow=[.02,.01,2.99];
    const wrist=stage===1?[.02,-1.61,2.59]:[.02,-1.34,3.70];
    const grip=add(wrist,[0,-.39,-.31]);
    tube(base.map((v,i)=>i===2?v-.20:v),base,.44,ink,24);
    tube(base,shoulder,.32,orange,24);
    for(const offset of [-.16,.16]){
      const shift=p=>add(p,[offset,0,0]);
      tube(shift(shoulder),shift(elbow),.158,alloy,4,.145,Math.PI/4);
      tube(shift(elbow),shift(wrist),.138,ivory,4,.10,Math.PI/4);
    }
    tube(add(shoulder,[0,0,.06]),add(elbow,[0,-.11,-.09]),.07,ink);
    tube(add(elbow,[0,0,.1]),add(wrist,[0,0,.07]),.046,orange);
    for(const [p,r] of [[shoulder,.22],[elbow,.19],[wrist,.13]]){
      tube(add(p,[-.27,0,0]),add(p,[.27,0,0]),r,ink);
      for(const s of [-1,1])tube(add(p,[s*.271,0,0]),add(p,[s*.29,0,0]),r*.60,orange,12);
    }
    tube(wrist,grip,.094,steel,8);
    box(grip[0]-.23,grip[1]-.1,grip[2]-.1,.46,.2,.2,ink);
    for(const s of [-1,1]){
      const a=add(grip,[s*.17,0,-.06]),b=add(grip,[s*.27,-.03,-.26]),c=add(grip,[s*.16,-.06,-.42]);
      tube(a,b,.061,alloy,4);tube(b,c,.056,alloy,4,.022);
    }
    if(stage===1)box(grip[0]-.145,grip[1]-.14,grip[2]-.47,.29,.27,.23,0x79b5a8);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  }
  let yaw=.72,pitch=.41,stage=0;
  function draw(){
    const r=surface.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
    if(!w||!h) return;
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const unitSize=Math.min(w/6.35,h/5.18);
    gl.uniform2f(scale,2*unitSize/w,2*unitSize/h);
    gl.uniform2f(orbit,yaw,pitch);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
  }
  build(0);draw();
  const viewer = surface.closest(".viewer");
  viewer.classList.add("interactive");
  document.querySelector(".switch-view").textContent = "Explore 3D concept";
  new ResizeObserver(draw).observe(surface);
  document.querySelectorAll(".stages button").forEach((button,i)=>button.addEventListener("click",()=>{
    stage=i;build(stage);yaw=[.72,1.1,-.7][i];draw();
  }));
  document.querySelector(".rotate").addEventListener("click",()=>{yaw+=Math.PI/6;draw()});
  let drag=null;
  surface.addEventListener("pointerdown",e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY};surface.setPointerCapture(e.pointerId)});
  surface.addEventListener("pointermove",e=>{
    if(!drag)return;
    yaw+=(e.clientX-drag.x)*.012;
    pitch=Math.min(.95,Math.max(.12,pitch+(e.clientY-drag.y)*.007));
    drag={x:e.clientX,y:e.clientY};draw();
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])surface.addEventListener(event,()=>{drag=null});
  surface.addEventListener("webglcontextlost",()=>viewer.classList.remove("interactive"));
})();
