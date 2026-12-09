(() => {
"use strict";
const KEY="voidforge.wallpaperStudio.v1";
const defaults={preset:"nebula",image:"",fit:"cover",position:"center",dim:28,blur:0,accent:"#8b5cf6",animated:false};
const presets={nebula:"radial-gradient(ellipse at 75% 15%,#263d85 0%,#11162f 40%,#050610 82%)",aurora:"linear-gradient(135deg,#07152a,#102b46 34%,#30205b 68%,#090817)",midnight:"radial-gradient(ellipse at 75% 15%,#30205b,#10152f 36%,#050610 78%)",ocean:"radial-gradient(ellipse at 20% 85%,#075985,#10152f 42%,#050610 80%)",galaxy:"radial-gradient(ellipse at 50% 49%,rgba(255,235,190,.98) 0%,rgba(255,190,115,.62) 2.2%,rgba(111,126,220,.3) 6%,transparent 15%),radial-gradient(ellipse at 52% 50%,transparent 0%,rgba(83,104,190,.2) 24%,transparent 48%),radial-gradient(ellipse at 25% 35%,rgba(53,91,180,.34),transparent 38%),radial-gradient(ellipse at 76% 68%,rgba(175,68,142,.22),transparent 34%),radial-gradient(ellipse at 50% 50%,#11172d 0%,#050711 68%,#020308 100%)"};
const clampNumber=(value,min,max,fallback)=>{if(value===null||value===undefined||value==="")return fallback;const number=Number(value);return Number.isFinite(number)?Math.min(max,Math.max(min,number)):fallback};
const normalizeState=value=>{
const saved=value&&typeof value==="object"&&!Array.isArray(value)?value:{};
const image=typeof saved.image==="string"&&/^data:image\/(?:png|jpeg|webp);base64,/i.test(saved.image)&&saved.image.length<=2800000?saved.image:"";
return {
preset:Object.prototype.hasOwnProperty.call(presets,saved.preset)?saved.preset:defaults.preset,
image,
fit:["cover","contain","100% 100%"].includes(saved.fit)?saved.fit:defaults.fit,
position:["center","top","bottom","left","right"].includes(saved.position)?saved.position:defaults.position,
dim:clampNumber(saved.dim,0,75,defaults.dim),
blur:clampNumber(saved.blur,0,12,defaults.blur),
accent:typeof saved.accent==="string"&&/^#[0-9a-f]{6}$/i.test(saved.accent)?saved.accent:defaults.accent,
animated:saved.animated===true
};
};
const read=()=>{try{return normalizeState(JSON.parse(localStorage.getItem(KEY)||"{}"))}catch{return {...defaults}}};
let state=read();
let activePreview=null;
const toast=message=>{const region=document.getElementById("toastRegion");if(region){const item=document.createElement("div");item.className="toast";item.textContent=message;region.append(item);setTimeout(()=>item.remove(),3200)}else console.info("[VoidForge]",message)};
const save=()=>{state=normalizeState(state);try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast("Wallpaper could not be saved. Try a smaller image.")}};
const apply=()=>{
const root=document.documentElement;
const wallpaper=state.image?'url("'+state.image+'")':(presets[state.preset]||presets.nebula);
root.style.setProperty("--vf-wallpaper-image",wallpaper);
root.style.setProperty("--vf-wallpaper-dim",String(state.dim/100));
root.style.setProperty("--vf-wallpaper-blur",state.blur+"px");
root.style.setProperty("--vf-wallpaper-fit",state.fit);
root.style.setProperty("--vf-wallpaper-position",state.position);
root.style.setProperty("--vf-wallpaper-accent",state.accent);
document.body.classList.add("vf-wallpaper-enabled");
document.body.classList.toggle("vf-wallpaper-animated",state.animated);
document.body.classList.toggle("vf-wallpaper-galaxy",!state.image&&state.preset==="galaxy");
if(activePreview){
activePreview.style.setProperty("--vf-preview-image",wallpaper);
activePreview.style.setProperty("--vf-preview-fit",state.fit);
activePreview.style.setProperty("--vf-preview-position",state.position);
activePreview.style.setProperty("--vf-preview-dim",String(state.dim/100));
activePreview.style.setProperty("--vf-preview-blur",state.blur+"px");
}
};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const field=(title,desc,control)=>{const row=el("div","vf-wallpaper-row"),copy=el("div","vf-wallpaper-copy");copy.append(el("strong","",title));if(desc)copy.append(el("small","",desc));row.append(copy,control);return row};
const button=(label,cls,fn)=>{const b=el("button",cls,label);b.type="button";b.addEventListener("click",fn);return b};
function drawPresetBackground(ctx,width,height){
if(state.preset==="galaxy"){
const base=ctx.createRadialGradient(width*.5,height*.49,0,width*.5,height*.49,Math.max(width,height)*.78);
base.addColorStop(0,"#20213b");base.addColorStop(.42,"#11172d");base.addColorStop(1,"#020308");ctx.fillStyle=base;ctx.fillRect(0,0,width,height);
ctx.save();ctx.translate(width*.5,height*.49);ctx.rotate(-.16);ctx.scale(1,.34);
for(let arm=0;arm<4;arm++){ctx.save();ctx.rotate(arm*Math.PI/2);ctx.beginPath();for(let i=0;i<=260;i++){const t=i/260,r=width*(.025+t*.48),a=t*Math.PI*2.7;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.strokeStyle=arm%2?"rgba(111,157,255,.12)":"rgba(231,126,190,.11)";ctx.lineWidth=Math.max(8,width*.012);ctx.shadowBlur=28;ctx.shadowColor=arm%2?"#719dff":"#e77ebe";ctx.stroke();ctx.restore()}
ctx.restore();
const core=ctx.createRadialGradient(width*.5,height*.49,0,width*.5,height*.49,width*.18);core.addColorStop(0,"rgba(255,250,226,.95)");core.addColorStop(.08,"rgba(255,207,137,.62)");core.addColorStop(.32,"rgba(125,145,235,.16)");core.addColorStop(1,"rgba(2,3,8,0)");ctx.fillStyle=core;ctx.fillRect(0,0,width,height);
for(let i=0;i<1250;i++){const x=(i*7919+37)%width,y=(i*3571+83)%height,a=.16+(i%9)*.055,size=i%23===0?2.1:1;ctx.fillStyle="rgba(226,235,255,"+a+")";ctx.fillRect(x,y,size,size)}
return;
}
const palettes={
nebula:{x:.75,y:.15,stops:[[0,"#263d85"],[.4,"#11162f"],[1,"#050610"]]},
midnight:{x:.75,y:.15,stops:[[0,"#30205b"],[.36,"#10152f"],[1,"#050610"]]},
ocean:{x:.2,y:.85,stops:[[0,"#075985"],[.42,"#10152f"],[1,"#050610"]]}
};
let gradient;
if(state.preset==="aurora"){
gradient=ctx.createLinearGradient(0,0,width,height);
[[0,"#07152a"],[.34,"#102b46"],[.68,"#30205b"],[1,"#090817"]].forEach(([stop,color])=>gradient.addColorStop(stop,color));
}else{
const palette=palettes[state.preset]||palettes.nebula;
const x=width*palette.x,y=height*palette.y;
gradient=ctx.createRadialGradient(x,y,0,x,y,Math.max(width,height)*.95);
palette.stops.forEach(([stop,color])=>gradient.addColorStop(stop,color));
}
ctx.fillStyle=gradient;
ctx.fillRect(0,0,width,height);
for(let index=0;index<180;index++){
const x=(index*271+91)%width;
const y=(index*137+43)%height;
const alpha=(index%5===0?.48:.18)+(index%7)*.035;
const size=index%9===0?2.5:1.2;
ctx.fillStyle="rgba(210,225,255,"+alpha+")";
ctx.fillRect(x,y,size,size);
}
}
function loadWallpaperImage(source){
return new Promise((resolve,reject)=>{
const image=new Image();
image.onload=()=>resolve(image);
image.onerror=()=>reject(new Error("The selected wallpaper image could not be decoded."));
image.src=source;
if(image.complete&&image.naturalWidth)resolve(image);
});
}
function drawImageToCanvas(ctx,image,width,height){
const imageWidth=image.naturalWidth||image.width;
const imageHeight=image.naturalHeight||image.height;
if(!imageWidth||!imageHeight)throw new Error("The selected wallpaper has no usable dimensions.");
let drawWidth=width,drawHeight=height,x=0,y=0;
if(state.fit!=="100% 100%"){
const scale=state.fit==="contain"?Math.min(width/imageWidth,height/imageHeight):Math.max(width/imageWidth,height/imageHeight);
drawWidth=imageWidth*scale;
drawHeight=imageHeight*scale;
x=(width-drawWidth)/2;
y=(height-drawHeight)/2;
if(state.position==="top")y=0;
if(state.position==="bottom")y=height-drawHeight;
if(state.position==="left")x=0;
if(state.position==="right")x=width-drawWidth;
}
ctx.save();
ctx.filter=state.blur>0?"blur("+state.blur+"px)":"none";
ctx.drawImage(image,x,y,drawWidth,drawHeight);
ctx.restore();
}
function drawAccentGlow(ctx,width,height){
const x=width*.78,y=height*.18;
const glow=ctx.createRadialGradient(x,y,0,x,y,width*.58);
glow.addColorStop(0,state.accent);
glow.addColorStop(1,"rgba(0,0,0,0)");
ctx.save();
ctx.globalAlpha=.16;
ctx.fillStyle=glow;
ctx.fillRect(0,0,width,height);
ctx.restore();
}
async function downloadPng(){
const canvas=document.createElement("canvas");
canvas.width=1920;
canvas.height=1080;
const ctx=canvas.getContext("2d");
if(!ctx){toast("PNG export is not available in this browser.");return}
try{
if(state.image){
const image=await loadWallpaperImage(state.image);
drawImageToCanvas(ctx,image,canvas.width,canvas.height);
}else{
drawPresetBackground(ctx,canvas.width,canvas.height);
}
drawAccentGlow(ctx,canvas.width,canvas.height);
if(state.dim>0){
ctx.fillStyle="rgba(5,5,16,"+(state.dim/100)+")";
ctx.fillRect(0,0,canvas.width,canvas.height);
}
const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
if(!blob){toast("PNG export failed.");return}
const url=URL.createObjectURL(blob);
const a=document.createElement("a");
a.href=url;
a.download="voidforge-"+(state.image?"custom":state.preset)+"-wallpaper.png";
document.body.appendChild(a);
a.click();
a.remove();
window.setTimeout(()=>URL.revokeObjectURL(url),1500);
toast("Current wallpaper exported as PNG.");
}catch(error){
console.error("[VoidForge] Wallpaper export failed:",error);
toast("Could not export this wallpaper. Try re-uploading your image.");
}
}
function render(host){
if(host.querySelector("#vfWallpaperStudio"))return;
const panel=el("section","studio-settings-group vf-wallpaper-panel");panel.id="vfWallpaperStudio";
const head=el("div","studio-settings-heading");head.append(el("h2","","Personalization & Wallpapers"),el("p","","Make the VoidForge launcher yours. Changes are saved on this device and apply immediately."));panel.append(head);
const preview=el("div","vf-wallpaper-preview");preview.setAttribute("aria-label","Wallpaper preview");activePreview=preview;preview.append(el("span","vf-preview-label","LIVE PREVIEW"));
const grid=el("div","vf-wallpaper-grid");
[["nebula","Void Nebula"],["aurora","Aurora Glass"],["midnight","Midnight"],["ocean","Deep Ocean"],["galaxy","Milky Way Galaxy"]].forEach(([id,label])=>{const card=button("","vf-wallpaper-choice",()=>{state.image="";state.preset=id;save();apply();renderAgain()});card.dataset.preset=id;const thumb=el("span","vf-wallpaper-thumb");thumb.dataset.preset=id;card.append(thumb,el("strong","",label),el("small","","Built-in gradient preset"));grid.append(card)});
panel.append(preview,el("h3","vf-wallpaper-subtitle","Wallpaper gallery"),grid);
const upload=document.createElement("input");upload.className="vf-wallpaper-file";upload.type="file";upload.accept="image/png,image/jpeg,image/webp";upload.id="vfWallpaperUpload";
const uploadLabel=el("label","vf-wallpaper-upload","＋ Upload PNG / JPG / WEBP");uploadLabel.htmlFor=upload.id;
upload.addEventListener("change",()=>{const file=upload.files&&upload.files[0];if(!file)return;if(!/^image\/(?:png|jpeg|webp)$/i.test(file.type)){toast("Use a PNG, JPG or WEBP image.");upload.value="";return}if(file.size>2*1024*1024){toast("Please choose an image smaller than 2 MB.");upload.value="";return}const reader=new FileReader();reader.onload=()=>{const image=String(reader.result||"");if(!/^data:image\/(?:png|jpeg|webp);base64,/i.test(image)){toast("That image could not be imported.");upload.value="";return}state.image=image;state.preset="nebula";save();apply();renderAgain();toast("Custom wallpaper applied.")};reader.onerror=()=>toast("Could not read that image.");reader.readAsDataURL(file)});
panel.append(upload,uploadLabel);
const fit=el("select","studio-select");[["cover","Fill screen"],["contain","Fit entire image"],["100% 100%","Stretch"]].forEach(([v,l])=>fit.add(new Option(l,v)));fit.value=state.fit;fit.addEventListener("change",()=>{state.fit=fit.value;save();apply()});
const position=el("select","studio-select");[["center","Center"],["top","Top"],["bottom","Bottom"],["left","Left"],["right","Right"]].forEach(([v,l])=>position.add(new Option(l,v)));position.value=state.position;position.addEventListener("change",()=>{state.position=position.value;save();apply()});
const dim=document.createElement("input");dim.type="range";dim.min="0";dim.max="75";dim.value=state.dim;dim.className="vf-wallpaper-range";const dimOut=el("output","vf-wallpaper-output",state.dim+"%");dim.addEventListener("input",()=>{state.dim=Number(dim.value);dimOut.textContent=state.dim+"%";save();apply()});
const blur=document.createElement("input");blur.type="range";blur.min="0";blur.max="12";blur.value=state.blur;blur.className="vf-wallpaper-range";const blurOut=el("output","vf-wallpaper-output",state.blur+"px");blur.addEventListener("input",()=>{state.blur=Number(blur.value);blurOut.textContent=state.blur+"px";save();apply()});
const accent=document.createElement("input");accent.type="color";accent.value=state.accent;accent.className="vf-wallpaper-color";accent.addEventListener("input",()=>{state.accent=accent.value;save();apply()});
const motion=document.createElement("input");motion.type="checkbox";motion.checked=!!state.animated;motion.className="vf-wallpaper-toggle";motion.addEventListener("change",()=>{state.animated=motion.checked;save();apply()});
const controls=el("div","vf-wallpaper-controls");
controls.append(field("Wallpaper scaling","Choose how the image fills your screen.",fit),field("Image position","Adjust the crop position.",position),field("Background dim","Keep icons and text readable.",dim),field("Background blur","Add a soft-focus effect.",blur),field("Accent color","Set the launcher highlight color.",accent),field("Slow ambient motion","Subtle animated gradient movement.",motion));
controls.children[2].append(dimOut);controls.children[3].append(blurOut);
panel.append(el("h3","vf-wallpaper-subtitle","Appearance controls"),controls);
const actions=el("div","vf-wallpaper-actions");
actions.append(button("Export current wallpaper (PNG)","secondary-button",downloadPng),button("Remove custom wallpaper","secondary-button",()=>{state.image="";state.preset="nebula";save();apply();renderAgain()}),button("Reset appearance","secondary-button",()=>{state={...defaults};save();apply();renderAgain();toast("Wallpaper and appearance reset.")}));
panel.append(actions,el("p","vf-wallpaper-note","Custom images are stored locally in this browser. Use PNG for the best wallpaper quality. Uploads are limited to 2 MB to protect browser storage."));
host.prepend(panel);
function renderAgain(){panel.remove();render(host)}
grid.querySelectorAll(".vf-wallpaper-choice").forEach(card=>card.classList.toggle("is-selected",!state.image&&card.dataset.preset===state.preset));
preview.style.setProperty("--vf-preview-image",state.image?'url("'+state.image+'")':(presets[state.preset]||presets.nebula));
apply();
}
function scan(){const view=document.querySelector("#viewRoot .settings-content");if(view)render(view)}
apply();new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan,{once:true});else scan();
})();