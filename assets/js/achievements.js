/* VoidForge achievements: browser-local, profile-aware progression. */
(function(root){
  "use strict";
  const KEY="vfAchievementDataV1";
  const definitions=[
    {id:"first-launch",name:"First Steps",desc:"Launch your first game.",icon:"🎮",group:"Explorer",test:s=>s.launches>=1},
    {id:"getting-started",name:"Getting Started",desc:"Launch 5 games.",icon:"🚀",group:"Explorer",test:s=>s.launches>=5},
    {id:"game-hopper",name:"Game Hopper",desc:"Launch 10 games.",icon:"🕹️",group:"Explorer",test:s=>s.launches>=10},
    {id:"arcade-regular",name:"Arcade Regular",desc:"Launch 25 games.",icon:"🎯",group:"Explorer",test:s=>s.launches>=25},
    {id:"voidforge-veteran",name:"VoidForge Veteran",desc:"Launch 50 games.",icon:"🏆",group:"Explorer",test:s=>s.launches>=50},
    {id:"collector",name:"Curious Collector",desc:"Try 5 different games.",icon:"🧭",group:"Explorer",test:s=>s.uniqueGames.length>=5},
    {id:"world-tour",name:"World Tour",desc:"Try 10 different games.",icon:"🌌",group:"Explorer",test:s=>s.uniqueGames.length>=10},
    {id:"xp-100",name:"Rising Star",desc:"Earn 100 mission XP.",icon:"✨",group:"Progression",test:s=>s.xp>=100},
    {id:"xp-500",name:"Power Player",desc:"Earn 500 mission XP.",icon:"💎",group:"Progression",test:s=>s.xp>=500},
    {id:"xp-1000",name:"Legendary",desc:"Earn 1,000 mission XP.",icon:"👑",group:"Progression",test:s=>s.xp>=1000},
    {id:"daily-claimer",name:"Daily Dedication",desc:"Claim a daily mission reward.",icon:"☀️",group:"Missions",test:s=>s.dailyClaims>=1},
    {id:"weekly-claimer",name:"Weekly Champion",desc:"Claim a weekly mission reward.",icon:"📅",group:"Missions",test:s=>s.weeklyClaims>=1},
    {id:"mission-master",name:"Mission Master",desc:"Claim 10 mission rewards.",icon:"🧠",group:"Missions",test:s=>s.totalClaims>=10}
  ];
  function profileId(){try{return localStorage.getItem("voidforgeActiveProfileV1")||"player-default"}catch{return "player-default"}}
  function empty(){return {launches:0,uniqueGames:[],xp:0,dailyClaims:0,weeklyClaims:0,totalClaims:0,unlocked:{}}}
  function readAll(){try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");return v&&typeof v==="object"?v:{}}catch{return {}}}
  function saveAll(v){try{localStorage.setItem(KEY,JSON.stringify(v));return true}catch{return false}}
  function get(){const all=readAll(),id=profileId(),s=all[id]&&typeof all[id]==="object"?all[id]:empty();s.uniqueGames=Array.isArray(s.uniqueGames)?s.uniqueGames:[];s.unlocked=s.unlocked&&typeof s.unlocked==="object"?s.unlocked:{};return s}
  function commit(s){const all=readAll();all[profileId()]=s;return saveAll(all)}
  function evaluate(){
    const s=get(),fresh=[];
    definitions.forEach(a=>{if(!s.unlocked[a.id]&&a.test(s)){s.unlocked[a.id]=Date.now();fresh.push(a)}});
    if(fresh.length)commit(s);
    fresh.forEach(a=>{try{root.dispatchEvent(new CustomEvent("voidforge:achievement-unlocked",{detail:a}))}catch{}});
    return {stats:s,definitions,unlocked:Object.keys(s.unlocked).length,total:definitions.length,fresh};
  }
  function recordLaunch(game){
    const s=get();s.launches++;
    const id=String(game&&(game.id||game.name||game.title)||"unknown").slice(0,120);
    if(!s.uniqueGames.includes(id))s.uniqueGames.push(id);
    commit(s);return evaluate();
  }
  function syncMissionProgress(){
    const s=get();
    try{
      const p=JSON.parse(localStorage.getItem("vfMissionProgressV1")||"{}");
      const daily=Number(p.dailyClaims)||0,weekly=Number(p.weeklyClaims)||0;
      const dailyFlag=p.dailyClaimed?1:0,weeklyFlag=p.weeklyClaimed?1:0;
      s.dailyClaims=Math.max(s.dailyClaims,daily,dailyFlag);
      s.weeklyClaims=Math.max(s.weeklyClaims,weekly,weeklyFlag);
      s.totalClaims=Math.max(s.totalClaims,Number(p.totalClaims)||0,s.dailyClaims+s.weeklyClaims);
      s.xp=Math.max(s.xp,Number(p.xp)||0);
    }catch{}
    try{const stats=JSON.parse(localStorage.getItem("vfMissionStatsV1")||"{}");s.xp=Math.max(s.xp,Number(stats.totalXp)||0)}catch{}
    commit(s);return evaluate();
  }
  function recordClaim(kind,amount){
    const s=get();s.xp+=Math.max(0,Number(amount)||0);s.totalClaims++;
    if(kind==="daily")s.dailyClaims++;if(kind==="weekly")s.weeklyClaims++;
    commit(s);return evaluate();
  }
  root.VoidForgeAchievements={definitions,evaluate,recordLaunch,recordClaim,syncMissionProgress,getProfileStats:get};
  if(root.document){root.addEventListener("voidforge:game-launch",e=>recordLaunch(e.detail));root.addEventListener("voidforge:mission-claimed",e=>recordClaim(e.detail&&e.detail.kind,e.detail&&e.detail.xp));}
})(typeof window!=="undefined"?window:globalThis);
