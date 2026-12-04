(() => {
"use strict";
const KEY="voidforge.wallpaperStudio.v1";
const defaults={preset:"nebula",image:"",fit:"cover",position:"center",dim:28,blur:0,accent:"#8b5cf6",animated:false};
const presets={nebula:"radial-gradient(ellipse at 75% 15%,#263d85 0%,#11162f 40%,#050610 82%)",aurora:"linear-gradient(135deg,#07152a,#102b46 34%,#30205b 68%,#090817)",midnight:"radial-gradient(ellipse at 75% 15%,#30205b,#10152f 36%,#050610 78%)",ocean:"radial-gradient(ellipse at 20% 85%,#075985,#10152f 42%,#050610 80%)"};
const read=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return {...defaults}}};
let state=read();
const toast=message=>{const region=document.getElementById("toastRegion");if(region){const item=document.createElement("div");item.className="toast";item.textContent=message;region.append(item);setTimeout(()=>item.remove(),3200)}else console.info("[VoidForge]",message)};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast("Wallpaper could not be saved. Try a smaller image.")}};
const apply=()=>{const root=document.documentElement;root.style.setProperty("--vf-wallpaper-image",state.image?'url("'+state.image+'")':(presets[state.preset]||presets.nebula));root.style.setProperty("--vf-wallpaper-dim",String(Number(state.dim)/100));root.style.setProperty("--vf-wallpaper-blur",Number(state.blur)+"px");root.style.setProperty("--vf-wallpaper-fit",state.fit);root.style.setProperty("--vf-wallpaper-position",state.position);root.style.setProperty("--vf-wallpaper-accent",state.accent);document.body.classList.add("vf-wallpaper-enabled");document.body.classList.toggle("vf-wallpaper-animated",!!state.animated)};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const field=(title,desc,control)=>{const row=el("div","vf-wallpaper-row"),copy=el("div","vf-wallpaper-copy");copy.append(el("strong","",title));if(desc)copy.append(el("small","",desc));row.append(copy,control);return row};
const button=(label,cls,fn)=>{const b=el("button",cls,label);b.type="button";b.addEventListener("click",fn);return b};
function downloadPng(){const canvas=document.createElement("canvas");canvas.width=1920;canvas.height=1080;const ctx=canvas.getContext("2d");const g=ctx.createLinearGradient(0,0,1920,1080);g.addColorStop(0,"#030611");g.addColorStop(.48,"#10152f");g.addColorStop(1,"#090719");ctx.fillStyle=g;ctx.fillRect(0,0,1920,1080);const glow=ctx.createRadialGradient(1430,260,30,1430,260,900);glow.addColorStop(0,"rgba(92,75,220,.58)");glow.addColorStop(1,"rgba(20,40,120,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,1920,1080);for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(-100,680+i*36);ctx.bezierCurveTo(400,450+i*40,1050,1000-i*22,2050,530+i*35);ctx.strokeStyle="rgba(90,135,255,"+(.12+i*.018)+")";ctx.lineWidth=28-i*2;ctx.shadowColor="#536cff";ctx.shadowBlur=26;ctx.stroke()}ctx.shadowBlur=0;for(let i=0;i<240;i++){const x=Math.random()*1920,y=Math.random()*1080;ctx.fillStyle="rgba(190,210,255,"+(Math.random()*.55+.12)+")";ctx.fillRect(x,y,Math.random()*2+1,Math.random()*2+1)}canvas.toBlob(blob=>{if(!blob){toast("PNG export failed.");return}const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="voidforge-nebula-wallpaper.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);toast("PNG wallpaper exported.")},"image/png")}
function render(host){
if(host.querySelector("#vfWallpaperStudio"))return;
const panel=el("section","studio-settings-group vf-wallpaper-panel");panel.id="vfWallpaperStudio";
const head=el("div","studio-settings-heading");head.append(el("h2","","Personalization & Wallpapers"),el("p","","Make the VoidForge launcher yours. Changes are saved on this device and apply immediately."));panel.append(head);
const preview=el("div","vf-wallpaper-preview");preview.setAttribute("aria-label","Wallpaper preview");preview.append(el("span","vf-preview-label","LIVE PREVIEW"));
const grid=el("div","vf-wallpaper-grid");
[["nebula","Void Nebula"],["aurora","Aurora Glass"],["midnight","Midnight"],["ocean","Deep Ocean"]].forEach(([id,label])=>{const card=button("","vf-wallpaper-choice",()=>{state.image="";state.preset=id;save();apply();renderAgain()});card.dataset.preset=id;const thumb=el("span","vf-wallpaper-thumb");thumb.dataset.preset=id;card.append(thumb,el("strong","",label),el("small","",id==="nebula"?"Included PNG wallpaper":"Built-in gradient"));grid.append(card)});
panel.append(preview,el("h3","vf-wallpaper-subtitle","Wallpaper gallery"),grid);
const upload=document.createElement("input");upload.className="vf-wallpaper-file";upload.type="file";upload.accept="image/png,image/jpeg,image/webp";upload.id="vfWallpaperUpload";
const uploadLabel=el("label","vf-wallpaper-upload","＋ Upload PNG / JPG / WEBP");uploadLabel.htmlFor=upload.id;
upload.addEventListener("change",()=>{const file=upload.files&&upload.files[0];if(!file)return;if(file.size>2*1024*1024){toast("Please choose an image smaller than 2 MB.");upload.value="";return}const reader=new FileReader();reader.onload=()=>{state.image=String(reader.result);state.preset="custom";save();apply();renderAgain();toast("Custom wallpaper applied.")};reader.onerror=()=>toast("Could not read that image.");reader.readAsDataURL(file)});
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
actions.append(button("Download PNG wallpaper","secondary-button",downloadPng),button("Remove custom wallpaper","secondary-button",()=>{state.image="";state.preset="nebula";save();apply();renderAgain()}),button("Reset appearance","secondary-button",()=>{state={...defaults};save();apply();renderAgain();toast("Wallpaper and appearance reset.")}));
panel.append(actions,el("p","vf-wallpaper-note","Custom images are stored locally in this browser. Use PNG for the best wallpaper quality. Uploads are limited to 2 MB to protect browser storage."));
host.prepend(panel);
function renderAgain(){panel.remove();render(host)}
grid.querySelectorAll(".vf-wallpaper-choice").forEach(card=>card.classList.toggle("is-selected",!state.image&&card.dataset.preset===state.preset));
preview.style.backgroundImage=state.image?'url("'+state.image+'")':(presets[state.preset]||presets.nebula);
apply();
}
function scan(){const view=document.querySelector("#viewRoot .settings-content");if(view)render(view)}
apply();new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan,{once:true});else scan();
})();