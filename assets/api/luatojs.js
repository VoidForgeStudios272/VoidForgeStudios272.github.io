/**
 * VoidForge LuaToJS v1.2.0
 * Dependency-free browser ES module for converting a practical Lua subset to JavaScript.
 * This is a transpiler, not a Lua VM. Inspect generated code before executing it.
 */
const LuaToJS = (() => {
  "use strict";
  const keywords=new Set("and break do else elseif end false for function if in local nil not or repeat return then true until while".split(" "));
  const multi=["...","==","~=","<=",">=","//","..","::","+=","-=","*=","/="];
  const fail=(message,line,col)=>{const e=new SyntaxError(message+" at "+line+":"+col);e.line=line;e.column=col;throw e;};
  function decodeString(raw){
    let out="";
    for(let i=0;i<raw.length;i++){
      const c=raw[i];
      if(c!=="\\"){out+=c;continue;}
      const n=raw[++i];
      if(n===undefined)break;
      const escapes={a:"\x07",b:"\b",f:"\f",n:"\n",r:"\r",t:"\t",v:"\x0b","\\":"\\",'"':'"',"'":"'"}; 
      if(Object.prototype.hasOwnProperty.call(escapes,n)){out+=escapes[n];continue;}
      if(n==="z"){while(i+1<raw.length&&/\s/.test(raw[i+1]))i++;continue;}
      if(n==="x"&&/^[0-9a-fA-F]{2}$/.test(raw.slice(i+1,i+3))){out+=String.fromCharCode(parseInt(raw.slice(i+1,i+3),16));i+=2;continue;}
      if(/[0-9]/.test(n)){let digits=n;while(digits.length<3&&/[0-9]/.test(raw[i+1]||""))digits+=raw[++i];out+=String.fromCharCode(Number(digits)%256);continue;}
      if(n==="\n")continue;
      out+=n;
    }
    return out;
  }
  function tokenize(source){
    const s=String(source??"").replace(/\r\n?/g,"\n"),out=[];let i=0,line=1,col=1;
    const advance=()=>{const c=s[i++];if(c==="\n"){line++;col=1}else col++;return c;};
    const add=(type,value,l,c)=>out.push({type,value,line:l,column:c});
    while(i<s.length){
      const c=s[i],l=line,k=col;
      if(/\s/.test(c)){advance();continue;}
      if(c==="-"&&s[i+1]==="-"){
        advance();advance();
        if(s[i]==="["&&s[i+1]==="["){advance();advance();while(i<s.length&&!(s[i]==="]"&&s[i+1]==="]"))advance();if(i<s.length){advance();advance();}}
        else while(i<s.length&&s[i]!=="\n")advance();
        continue;
      }
      if(c==="'"||c==='"'){
        const q=advance();let raw="";
        while(i<s.length&&s[i]!==q){if(s[i]==="\\"){raw+=advance();if(i<s.length)raw+=advance();}else raw+=advance();}
        if(i>=s.length)fail("Unterminated string",l,k);advance();
        const value=decodeString(raw);
        add("string",value,l,k);continue;
      }
      if(c==="["&&s[i+1]==="["){
        advance();advance();let raw="";while(i<s.length&&!(s[i]==="]"&&s[i+1]==="]"))raw+=advance();
        if(i>=s.length)fail("Unterminated long string",l,k);advance();advance();add("string",raw,l,k);continue;
      }
      if(/[0-9]/.test(c)||(c==="."&&/[0-9]/.test(s[i+1]||""))){
        let raw="";
        if(s.startsWith("0x",i)||s.startsWith("0X",i)){raw+=advance();raw+=advance();while(i<s.length&&/[0-9a-fA-F_]/.test(s[i]))raw+=advance();}
        else if(s.startsWith("0b",i)||s.startsWith("0B",i)){raw+=advance();raw+=advance();while(i<s.length&&/[01_]/.test(s[i]))raw+=advance();}
        else {while(i<s.length&&/[0-9_]/.test(s[i]))raw+=advance();if(s[i]==="."&&s[i+1]!=="."){raw+=advance();while(i<s.length&&/[0-9_]/.test(s[i]))raw+=advance();}if(s[i]==="e"||s[i]==="E"){raw+=advance();if(s[i]==="+"||s[i]==="-")raw+=advance();if(!/[0-9]/.test(s[i]||""))fail("Invalid numeric exponent",l,k);while(i<s.length&&/[0-9_]/.test(s[i]))raw+=advance();}}
        add("number",raw.replace(/_/g,""),l,k);continue;
      }
      if(/[A-Za-z_]/.test(c)){let raw="";while(i<s.length&&/[A-Za-z0-9_]/.test(s[i]))raw+=advance();add(keywords.has(raw)?"keyword":"identifier",raw,l,k);continue;}
      const op=multi.find(x=>s.startsWith(x,i));
      if(op){for(let n=0;n<op.length;n++)advance();add("operator",op,l,k);continue;}
      if("+-*/%^#=<>;:,().{}[]".includes(c)){advance();add("operator",c,l,k);continue;}
      fail("Unexpected character "+JSON.stringify(c),l,k);
    }
    out.push({type:"eof",value:"<eof>",line,column:col});return out;
  }
  const prec={or:1,and:2,"==":3,"~=":3,"<":3,">":3,"<=":3,">=":3,"..":4,"+":5,"-":5,"*":6,"/":6,"//":6,"%":6,"^":8};
  class Parser{
    constructor(tokens){this.tokens=tokens;this.i=0;this.warnings=[];this.forCounter=0;}
    peek(n=0){return this.tokens[this.i+n]||this.tokens[this.tokens.length-1];}
    is(v){return this.peek().value===v;}
    take(){return this.tokens[this.i++];}
    eat(v){if(this.is(v)){this.take();return true;}return false;}
    need(v){if(!this.eat(v))this.error("Expected "+v);}
    error(m){const t=this.peek();fail(m+", got "+t.value,t.line,t.column);}
    name(){if(this.peek().type!=="identifier")this.error("Expected identifier");return this.take().value;}
    semis(){while(this.eat(";")){}}
    block(stops=[]){const a=[];this.semis();while(this.peek().type!=="eof"&&!stops.includes(this.peek().value)){a.push(this.statement());this.semis();}return a.join("\n");}
    statement(){
      if(this.eat("local")){
        if(this.eat("function")){const n=this.name();return "let "+n+" = "+this.funcBody()+";";}
        const ns=[this.name()];while(this.eat(","))ns.push(this.name());
        const vs=this.eat("=")?this.exprList():[];
        return "let "+ns.map((n,i)=>n+" = "+(vs[i]??"undefined")).join(", ")+";";
      }
      if(this.eat("function")){
        let target=this.name();while(this.eat("."))target+="."+this.name();
        let self=false;if(this.eat(":")){target+="."+this.name();self=true;}
        return target+" = "+this.funcBody(self)+";";
      }
      if(this.eat("if")){
        const branches=[];let cond=this.expression();this.need("then");branches.push([cond,this.block(["elseif","else","end"])]);
        while(this.eat("elseif")){cond=this.expression();this.need("then");branches.push([cond,this.block(["elseif","else","end"])]);}
        let out=branches.map(([c,b],i)=>(i?"else ":"")+"if (__luaTruthy("+c+")) {\n"+b+"\n}").join(" ");
        if(this.eat("else"))out+=" else {\n"+this.block(["end"])+"\n}";
        this.need("end");return out;
      }
      if(this.eat("while")){const c=this.expression();this.need("do");const b=this.block(["end"]);this.need("end");return "while (__luaTruthy("+c+")) {\n"+b+"\n}";}
      if(this.eat("repeat")){const b=this.block(["until"]);this.need("until");return "do {\n"+b+"\n} while (!__luaTruthy("+this.expression()+"));";}
      if(this.eat("for")){
        const ns=[this.name()];
        if(this.eat("=")){
          const start=this.expression();this.need(",");const finish=this.expression();const step=this.eat(",")?this.expression():"1";
          this.need("do");const b=this.block(["end"]);this.need("end");
          const id=++this.forCounter;
          const startName="$__vf_for_start_"+id,limitName="$__vf_for_limit_"+id,stepName="$__vf_for_step_"+id;
          return "{\nconst "+startName+" = ("+start+");\nconst "+limitName+" = ("+finish+");\nconst "+stepName+" = ("+step+");\nfor (let "+ns[0]+" = "+startName+"; "+stepName+" >= 0 ? "+ns[0]+" <= "+limitName+" : "+ns[0]+" >= "+limitName+"; "+ns[0]+" += "+stepName+") {\n"+b+"\n}\n}";
        }
        while(this.eat(","))ns.push(this.name());this.need("in");const iter=this.expression();
        this.need("do");const b=this.block(["end"]);this.need("end");
        let iterable=iter;
        if(iter.startsWith("ipairs("))iterable="__luaIpairs("+iter.slice(7,-1)+")";
        else if(iter.startsWith("pairs("))iterable="__luaPairs("+iter.slice(6,-1)+")";
        else iterable="__luaPairs("+iter+")";
        return "for (const ["+ns.join(", ")+"] of "+iterable+") {\n"+b+"\n}";
      }
      if(this.eat("do")){const b=this.block(["end"]);this.need("end");return "{\n"+b+"\n}";}
      if(this.eat("return"))return ["end","else","elseif","until",";","<eof>"].includes(this.peek().value)?"return;":"return "+this.exprList().join(", ")+";";
      if(this.eat("break"))return "break;";
      const first=this.suffixed();
      if(["=",",","+=","-=","*=","/="].includes(this.peek().value)){
        const targets=[first];while(this.eat(","))targets.push(this.suffixed());
        const op=this.take().value,values=this.exprList();
        return targets.map((t,i)=>{
          const v=values[i]??"undefined";
          if(op!=="=")return t+" "+op+" "+v+";";
          if(t.startsWith("__luaGet("))return t.replace(/^__luaGet\(/,"__luaSet(").slice(0,-1)+", "+v+");";
          return t+" = "+v+";";
        }).join("\n");
      }
      return first+";";
    }
    funcBody(self=false){
      this.need("(");const args=self?["self"]:[];
      if(!this.is(")")){if(this.eat("..."))args.push("...args");else{args.push(this.name());while(this.eat(",")){if(this.eat("...")){args.push("...args");break;}args.push(this.name());}}}
      this.need(")");const b=this.block(["end"]);this.need("end");return "function("+args.join(", ")+") {\n"+b+"\n}";
    }
    exprList(){const a=[this.expression()];while(this.eat(","))a.push(this.expression());return a;}
    expression(min=0){
      let left;
      if(["not","-","#"].includes(this.peek().value)){const op=this.take().value,x=this.expression(7);left=op==="not"?"(!__luaTruthy("+x+"))":op==="#"?"__luaLen("+x+")":op+x;}
      else if(this.eat("..."))left="...args";
      else left=this.suffixed();
      while(true){
        const op=this.peek().value,p=prec[op]||0;if(p<=min)break;this.take();
        const right=this.expression(p-(op==="^"||op===".."?1:0));
        if(op==="and")left="__luaAnd("+left+", () => "+right+")";
        else if(op==="or")left="__luaOr("+left+", () => "+right+")";
        else if(op==="..")left="__luaConcat("+left+", "+right+")";
        else if(op==="//")left="Math.floor("+left+" / "+right+")";
        else if(op==="%")left="__luaMod("+left+", "+right+")";
        else {const js=op==="~="?"!==":op==="=="?"===":op==="^"?"**":op;left="("+left+" "+js+" "+right+")";}
      }
      return left;
    }
    suffixed(){
      let out=this.primary();
      while(true){
        if(this.eat("."))out="__luaGet("+out+", "+JSON.stringify(this.name())+")";
        else if(this.eat("[")){const k=this.expression();this.need("]");out="__luaGet("+out+", "+k+")";}
        else if(this.eat(":")){const m=this.name(),a=this.args();out="__luaMethod("+out+", "+JSON.stringify(m)+", ["+a.join(", ")+"])";}
        else if(this.is("("))out+="("+this.args().join(", ")+")";
        else if(this.peek().type==="string")out+="("+JSON.stringify(this.take().value)+")";
        else if(this.is("{"))out+="("+this.table()+")";
        else break;
      }
      return out;
    }
    args(){this.need("(");const a=this.is(")")?[]:this.exprList();this.need(")");return a;}
    primary(){
      const t=this.peek();
      if(this.eat("(")){const x=this.expression();this.need(")");return "("+x+")";}
      if(this.is("{"))return this.table();
      if(this.eat("function"))return this.funcBody();
      if(t.type==="number"){this.take();return t.value;}
      if(t.type==="string"){this.take();return JSON.stringify(t.value);}
      if(t.type==="identifier"){this.take();return t.value;}
      if(this.eat("nil"))return "null";if(this.eat("true"))return "true";if(this.eat("false"))return "false";
      this.error("Expected expression");
    }
    table(){
      this.need("{");const fields=[];let n=1;
      while(!this.is("}")&&this.peek().type!=="eof"){
        let k,v;
        if(this.eat("[")){k=this.expression();this.need("]");this.need("=");v=this.expression();}
        else if(this.peek().type==="identifier"&&this.peek(1).value==="="){k=JSON.stringify(this.take().value);this.take();v=this.expression();}
        else{k=String(n++);v=this.expression();}
        fields.push("["+k+", "+v+"]");if(!this.eat(",")&&!this.eat(";"))break;
      }
      this.need("}");return "__luaTable(["+fields.join(", ")+"])";
    }
  }
  const runtime = [
    "const __luaTruthy = v => v !== false && v !== null && v !== undefined;",
    "const __luaAnd = (a, b) => __luaTruthy(a) ? b() : a;",
    "const __luaOr = (a, b) => __luaTruthy(a) ? a : b();",
    "const __luaConcat = (a,b) => String(a==null?'nil':a) + String(b==null?'nil':b);",
    "const __luaMod = (a,b) => a-Math.floor(a/b)*b;",
    "const __luaTable = (entries) => {",
    "  const arr = entries.every(([k]) => /^[1-9]\\d*$/.test(String(k)));",
    "  if (arr) { const a=[]; for (const [k,v] of entries) if(v!=null)a[Number(k)-1]=v; return a; }",
    "  const o=Object.create(null); for (const [k,v] of entries) if(v!=null)o[k]=v; return o;",
    "};",
    "const __luaGet = (o,k) => { if(o==null)throw new TypeError('attempt to index nil');if(k==null)throw new TypeError('table index is nil');const value=Array.isArray(o)&&typeof k==='number'&&Number.isInteger(k)&&k>=1?o[k-1]:o[k];return value==null?null:value; };",
    "const __luaSet = (o,k,v) => { if(o==null)throw new TypeError('attempt to index nil');if(k==null)throw new TypeError('table index is nil');const index=Array.isArray(o)&&typeof k==='number'&&Number.isInteger(k)&&k>=1;if(v==null){if(index)delete o[k-1];else delete o[k];}else if(index)o[k-1]=v;else o[k]=v;return v; };",
    "const __luaMethod = (o,k,args) => { const fn=__luaGet(o,k);if(typeof fn!=='function')throw new TypeError('attempt to call a non-function value');return fn(o,...args); };",
    "const __luaMethod = (o,k,args) => { const fn=__luaGet(o,k);if(typeof fn!=='function')throw new TypeError('attempt to call a non-function value');return fn(o,...args); };",
    "const __luaLen = v => { if(v==null)throw new TypeError('attempt to get length of nil');if(typeof v==='string')return v.length; if(Array.isArray(v)){let n=0;while(n<v.length&&v[n]!=null)n++;return n;} if(v&&typeof v==='object'){let n=0;while(Object.prototype.hasOwnProperty.call(v,n+1)&&v[n+1]!=null)n++;return n;}throw new TypeError('attempt to get length of a non-table value'); };",
    "const __luaPairs = o => { if(o==null||typeof o!=='object')throw new TypeError('bad argument to pairs (table expected)');return Array.isArray(o)?o.flatMap((v,i)=>Object.prototype.hasOwnProperty.call(o,i)&&v!=null?[[i+1,v]]:[]):Object.entries(o).filter(([,v])=>v!=null); };",
    "const __luaIpairs = o => { const out=[]; if(o==null||typeof o!=='object')throw new TypeError('bad argument to ipairs (table expected)');for(let i=1;i<=__luaLen(o);i++){const v=Array.isArray(o)?o[i-1]:o[i];if(v==null)break;out.push([i,v]);}return out; };",
    "const print = (...a) => console.log(...a);",
    "const tostring = v => v==null?'nil':String(v);",
    "const tonumber = (v,base) => { if(typeof v==='number')return base===undefined?v:null; if(typeof v!=='string')return null; const s=v.trim(); if(!s)return null; if(base!==undefined){if(!Number.isInteger(base)||base<2||base>36)return null;const digits=s.replace(/^[+-]/,'');if(!digits||!/^[0-9a-z]+$/i.test(digits)||Array.from(digits).some(c=>parseInt(c,36)>=base))return null;const n=parseInt(s,base);return Number.isNaN(n)?null:n;} if(!/^[+-]?0[xX][0-9a-fA-F]+$/.test(s)&&!/^[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(s))return null;const n=Number(s);return Number.isNaN(n)?null:n; };",
    "const type = v => v==null?'nil':Array.isArray(v)?'table':typeof v==='function'?'function':typeof v==='number'?'number':typeof v==='string'?'string':typeof v==='boolean'?'boolean':typeof v==='object'?'table':'nil';",
    "const ipairs = __luaIpairs, pairs = __luaPairs, assert = (v,m='assertion failed!') => { if(!__luaTruthy(v)) throw String(m); return v; }, error = m => { throw String(m); };",
    "const pcall = (fn,...args) => { try { return [true,fn(...args)]; } catch(e) { return [false,e&&e.message?e.message:String(e)]; } };",
    "const xpcall = (fn,handler,...args) => { try { return [true,fn(...args)]; } catch(e) { try { return [false,handler(e)]; } catch(h) { return [false,String(h)]; } } };",
    "const select = (i,...args) => i==='#'?args.length:args.slice(i<0?Math.max(0,args.length+i):i-1);",
    "const next = (o,k) => { const all=__luaPairs(o); const i=k==null?0:all.findIndex(([key])=>String(key)===String(k))+1; return i<=0||i>=all.length?null:all[i]; };",
    "const rawget = __luaGet, rawset = (o,k,v) => { __luaSet(o,k,v); return o; }, rawequal = (a,b) => a===b;",
    "const math = {abs:Math.abs,acos:Math.acos,asin:Math.asin,atan:Math.atan,ceil:Math.ceil,cos:Math.cos,deg:x=>x*180/Math.PI,exp:Math.exp,floor:Math.floor,fmod:(a,b)=>a%b,huge:Infinity,log:Math.log,max:Math.max,min:Math.min,mod:(a,b)=>a-Math.floor(a/b)*b,pi:Math.PI,rad:x=>x*Math.PI/180,random:(a,b)=>{if(a===undefined)return Math.random();if(b===undefined){b=a;a=1;}if(!Number.isInteger(a)||!Number.isInteger(b)||b<a)throw new Error('bad argument to random interval');return Math.floor(Math.random()*(b-a+1))+a;},randomseed:()=>undefined,sin:Math.sin,sqrt:Math.sqrt,tan:Math.tan,tointeger:x=>Number.isFinite(Number(x))?Math.trunc(Number(x)):null,type:x=>Number.isInteger(x)?'integer':typeof x==='number'?'float':null,ult:(a,b)=>(a>>>0)<(b>>>0)};",
    "const string = {len:s=>String(s).length,lower:s=>String(s).toLowerCase(),upper:s=>String(s).toUpperCase(),sub:(s,a,b)=>{s=String(s);const n=s.length;let i=Number(a),j=b===undefined?-1:Number(b);i=i<0?n+i+1:i;j=j<0?n+j+1:j;i=Math.max(1,i);j=Math.min(n,j);return j<i?'':s.slice(i-1,j);},rep:(s,n,sep='')=>Array(Math.max(0,Math.trunc(n))).fill(String(s)).join(sep),reverse:s=>Array.from(String(s)).reverse().join(''),byte:(s,i=1,j=i)=>Array.from(String(s).slice(i-1,j),c=>c.charCodeAt(0)),char:(...xs)=>String.fromCharCode(...xs),format:(fmt,...xs)=>String(fmt).replace(/%%|%[sdif]/g,m=>m==='%%'?'%':String(xs.shift()))};",
    "const table = {insert:(a,...x)=>x.length===1?a.push(x[0]):a.splice(x[0]-1,0,x[1]),remove:(a,p)=>a.splice((p||__luaLen(a))-1,1)[0],concat:(a,sep='',i=1,j=__luaLen(a))=>a.slice(i-1,j).join(sep),pack:(...xs)=>{xs.n=xs.length;return xs},unpack:(a,i=1,j=__luaLen(a))=>a.slice(i-1,j),sort:(a,fn)=>a.sort(fn?((x,y)=>fn(x,y)?-1:fn(y,x)?1:0):((x,y)=>x<y?-1:x>y?1:0))};",
  ].join("\n");
  function convert(source,options={}){
    const parser=new Parser(tokenize(source));const body=parser.block();
    return {code:(options.runtime===false?"":runtime)+"\n"+body+"\n",warnings:parser.warnings,features:["locals","functions","tables","conditionals","loops","expressions","calls"]};
  }
  return Object.freeze({convert,transpile:(source,options)=>convert(source,options).code,tokenize,version:"1.2.1"});
})();
if(typeof window!=="undefined")window.LuaToJS=LuaToJS;
export {LuaToJS};
export default LuaToJS;
