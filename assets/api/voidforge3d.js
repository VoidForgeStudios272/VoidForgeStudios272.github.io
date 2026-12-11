/* VoidForge 3D Engine — lightweight WebGL fallback, no Three.js dependency. */
const VERT=`attribute vec3 p;uniform mat4 mvp;uniform vec3 tint;varying vec3 c;void main(){gl_Position=mvp*vec4(p,1.0);c=tint;}`;
const FRAG=`precision mediump float;varying vec3 c;void main(){float l=.62+.38*max(0.0,dot(normalize(vec3(.35,.8,.45)),normalize(vec3(.2,.8,.4))));gl_FragColor=vec4(c*l,1.0);}`;
const cube=new Float32Array([
-1,-1,-1,1,-1,-1,1,1,-1,-1,-1,-1,1,1,-1,-1,1,-1,
-1,-1,1,1,-1,1,1,1,1,-1,-1,1,1,1,1,-1,1,1,
-1,-1,-1,-1,1,-1,-1,1,1,-1,-1,-1,-1,1,1,-1,-1,1,
1,-1,-1,1,1,-1,1,1,1,1,-1,-1,1,1,1,1,-1,1,
-1,-1,-1,-1,-1,1,1,-1,1,-1,-1,-1,1,-1,1,1,-1,-1,
-1,1,-1,-1,1,1,1,1,1,-1,1,-1,1,1,1,1,1,-1]);
function matMul(a,b){const o=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function perspective(f,a,n,z){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(z+n)/(n-z);o[11]=-1;o[14]=2*z*n/(n-z);return o}
function look(eye,center){let z=norm(sub(eye,center)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function model(x,y,z,sx,sy,sz,ry=0){const c=Math.cos(ry),s=Math.sin(ry);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1])}
export function startFallback({mount,mode='racing'}={}){
 mode=({platform:'survival',horror:'survival',squid:'survival',tower:'arena',explore:'survival',amongus:'survival','among-us':'survival',keyboardescape:'survival',liveworlds:'survival',minecraft:'survival'})[mode]||mode;
 const canvas=document.createElement('canvas');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';mount.style.position='fixed';mount.appendChild(canvas);
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false})||canvas.getContext('experimental-webgl');
 if(!gl){mount.innerHTML='<div style="padding:30px;color:white">WebGL is not available in this browser.</div>';return}
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,cube,gl.STATIC_DRAW);const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,0,0);
 const mvpLoc=gl.getUniformLocation(program,'mvp'),colorLoc=gl.getUniformLocation(program,'tint');
 gl.enable(gl.DEPTH_TEST);gl.clearColor(mode==='survival'?.025:.018,mode==='arena'?.018:.035,mode==='racing'?.09:.075,1);
 let x=0,z=mode==='survival'?2:3,score=0,active=false,paused=false,dead=false,last=0,spawn=0,objects=[],crystals=[],bots=[],keys={},attackLatch=false;
 const scoreEl=document.querySelector('#score'),hint=document.querySelector('#hint'),start=document.querySelector('#start');
 const colors={floor:[.045,.075,.13],road:[.075,.09,.16],rail:[.3,.19,.95],player:[.1,.72,.95],enemy:[.98,.2,.39],crystal:[.18,.98,.78],wall:[.13,.17,.29],line:[.16,.7,.95]};
 function box(cam,proj,pos,scale,color,rot=0){const m=model(pos[0],pos[1],pos[2],scale[0],scale[1],scale[2],rot);gl.uniformMatrix4fv(mvpLoc,false,matMul(proj,matMul(cam,m)));gl.uniform3fv(colorLoc,color);gl.drawArrays(gl.TRIANGLES,0,36)}
 function resize(){const d=Math.min(devicePixelRatio||1,1.7),w=Math.max(1,Math.floor(canvas.clientWidth*d)),h=Math.max(1,Math.floor(canvas.clientHeight*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}}
 function spawnObject(){if(mode==='racing'){const lane=[-3.5,-1.75,0,1.75,3.5][Math.floor(Math.random()*5)];objects.push({x:lane,z:-42})}else if(mode==='survival'){if(crystals.length<10-score)crystals.push({x:(Math.random()-.5)*23,z:-4-Math.random()*30});}else bots.push({x:(Math.random()-.5)*16,z:-8-Math.random()*12})}
 function finish(msg){dead=true;active=false;hint.textContent=msg;start.classList.remove('hidden');start.querySelector('h1').textContent=mode==='racing'?'Run over':mode==='survival'?'Mission failed':'Arena breached';start.querySelector('p').textContent='Score: '+score+' · Tap Start game to retry.';start.querySelector('#play').textContent='Play again'}
 function reset(){x=0;z=mode==='survival'?2:3;score=0;objects=[];crystals=[];bots=[];spawn=0;dead=false;active=true;paused=false;scoreEl.textContent='0';hint.textContent='Fallback mode · VoidForge 3D Engine';start.classList.add('hidden');if(mode==='survival')for(let i=0;i<10;i++)crystals.push({x:(Math.random()-.5)*22,z:-5-Math.random()*34});if(mode==='arena')for(let i=0;i<4;i++)spawnObject()}
 function bind(id,key){const el=document.getElementById(id);if(!el)return;el.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>keys[key]=false))}
 bind('left','arrowleft');bind('right','arrowright');bind('up','arrowup');bind('down','arrowdown');bind('attack',' ');
 addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
 document.querySelector('#play').addEventListener('click',e=>{if(dead){e.stopImmediatePropagation();reset()}else reset()},true);
 document.querySelector('#pause').addEventListener('click',()=>{paused=!paused});
 function frame(t){requestAnimationFrame(frame);resize();const dt=Math.min((t-last)/1000||0,.04);last=t;if(active&&!paused&&!dead){const dx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),dz=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);x=Math.max(mode==='racing'?-4.8:-10,Math.min(mode==='racing'?4.8:10,x+dx*dt*6));if(mode!=='racing')z=Math.max(-28,Math.min(10,z+dz*dt*6));spawn+=dt;if(spawn>(mode==='racing'?.9:mode==='arena'?2:1.2)){spawnObject();spawn=0}
 if(mode==='racing'){objects.forEach(o=>o.z+=dt*(12+score*.025));objects=objects.filter(o=>{if(o.z>7){score+=10;scoreEl.textContent=score;return false}if(Math.abs(o.z-z)<1.5&&Math.abs(o.x-x)<1.1)finish('Collision!');return true})}
 if(mode==='survival'){crystals=crystals.filter(c=>{if(Math.hypot(c.x-x,c.z-z)<1.6){score++;scoreEl.textContent=score+'/10';return false}return true});if(score>=10)finish('All crystals recovered!')}
 if(mode==='arena'){bots.forEach(b=>{const d=Math.hypot(x-b.x,z-b.z)||1;b.x+=(x-b.x)/d*dt*1.1;b.z+=(z-b.z)/d*dt*1.1;if(d<1.1)finish('A training bot caught you')});if(keys[' ']&&!attackLatch){attackLatch=true;bots=bots.filter(b=>{if(Math.hypot(x-b.x,z-b.z)<3){score++;scoreEl.textContent=score+' KOs';return false}return true})}if(!keys[' '])attackLatch=false;if(!bots.length){for(let i=0;i<4+Math.min(score,8);i++)spawnObject()}}
 }
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const aspect=canvas.width/canvas.height,proj=perspective(1.05,aspect,.1,100),eye=mode==='racing'?[x*.18,7,10]:[x*.22,10,z+11],target=mode==='racing'?[x*.12,0,-8]:[x,0,z-5],cam=look(eye,target);
 box(cam,proj,[0,-.55,-18],[mode==='racing'?6:12,.45,42],colors.floor);
 if(mode==='racing'){box(cam,proj,[0,-.05,-20],[5.5,.04,42],colors.road);for(let k=-38;k<8;k+=5)box(cam,proj,[0,.02,k],[.06,.025,1.1],colors.line);for(const q of [-5.8,5.8])box(cam,proj,[q,.2,-20],[.08,.22,42],colors.rail);objects.forEach(o=>box(cam,proj,[o.x,.55,o.z],[.58,.65,1],colors.enemy))}
 else {for(let i=-5;i<=5;i++)box(cam,proj,[i*2,.01,-12],[.012,.012,25],colors.line);if(mode==='survival')crystals.forEach(c=>box(cam,proj,[c.x,.65,c.z],[.35,.55,.35],colors.crystal,t*.002));else bots.forEach(b=>box(cam,proj,[b.x,.65,b.z],[.55,.65,.55],colors.enemy,t*.001))}
 box(cam,proj,[x,.65,z],[.48,.65,.48],colors.player,t*.001);if(mode==='arena')box(cam,proj,[x,1.5,z],[.35,.3,.35],[.75,.9,1]);
 }
 requestAnimationFrame(frame);return {engine:'VoidForge3D',mode};
}
