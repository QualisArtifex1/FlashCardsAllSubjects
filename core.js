function hashString(str){
    let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for(let i=0, ch; i<str.length; i++){
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  
const sample=`amo	to love
aqua	water
bellum	war
caelum	sky
domus	house
equus	horse
fides	trust
gladius	sword
insula	island
iter	journey
liber	book
lux	light
mare	sea
miles	soldier
nox	night
pax	peace
rex	king
silva	forest
terra	land
urbs	city
via	road
vita	life
vox	voice
amicus	friend`;
const day=86400000,now=()=>Date.now(),num=x=>Number.isFinite(+x)&&+x>0?+x:0;
const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/[.!?…]+$/,'').replace(/\s+/g,' ');
const uid=()=>crypto.randomUUID();
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function card(f,b,x={}){
 const front=String(f??'').trim(),back=String(b??'').trim();
 return {front,back,star:!!x.star,missed:!!x.missed,got:num(x.got),missedCount:num(x.missedCount),last:num(x.last),stage:Math.min(6,Math.floor(num(x.stage))),due:num(x.due)}
}
const fresh=c=>!c.got&&!c.missedCount&&!c.missed;
const level=c=>fresh(c)?'New':c.missed?'Missed':c.stage>=3?'Mastered':'Learning';
const filters={'All cards':()=>true,'Review today':c=>fresh(c)||c.missed||c.due<=now(),'Missed':c=>c.missed,'Starred':c=>c.star,'New':fresh,'Learning':c=>level(c)==='Learning','Mastered':c=>level(c)==='Mastered'};
function historyFor(raw){
 return Array.isArray(raw)?raw.filter(h=>h&&num(h.date)).map(h=>({date:num(h.date),mode:String(h.mode||'Review'),right:num(h.right),total:num(h.total),seconds:num(h.seconds)})).slice(-200):[]
}
function deck(name,cards,history=[],demo=false){return {id:uid(),name:String(name||'Untitled deck').trim()||'Untitled deck',cards,history:historyFor(history),demo}}
function splitTable(raw,sep){
 const table=[];let row=[],v='',q=false;
 for(let i=0;i<=raw.length;i++){
  let c=i===raw.length?'\n':raw[i];
  if(c==='"'&&(!v||q)){
   if(q&&raw[i+1]==='"'){v+='"';i++}else q=!q
  }else if(!q&&(c===sep||c==='\n')){
   row.push(v.trim());v='';if(c==='\n'){table.push(row);row=[]}
  }else v+=c
 }
 if(q)throw Error('Unclosed quotation mark. Check the last few rows.')
 return table
}
const separators={Auto:'',Tab:'\t',Comma:',',Semicolon:';',Pipe:'|',Colon:':','Spaced dash':' - ','Two spaces':'  ',Arrow:'→'};
function parse(raw,fmt='Auto',header=false){
 let skip=0,dupes=0,groups=[];
 raw=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(/^\s*[\[{]/.test(raw)&&fmt==='Auto'){
  let obj;try{obj=JSON.parse(raw)}catch{throw Error('Check the JSON file or choose a separator.')}
  groups=obj.decks??[Array.isArray(obj)?{cards:obj}:obj];
  if(!Array.isArray(groups)||groups.some(d=>!d||!Array.isArray(d.cards)))throw Error('Choose a backup with a cards list.')
 }else{
  const line=raw.split('\n').find(x=>x.trim())||'';
  const sep=separators[fmt]||['\t','→','↔','⇄','=>','->','|',' - ',' – ',' — ',' : ','  ',';',',',':'].find(x=>line.includes(x))||'\t';
  const table=sep.length===1?splitTable(raw,sep):raw.split('\n').map(l=>l.split(sep));
  if(header)table.shift();
  groups=[{cards:table.filter(r=>r.some(v=>v.trim())).map(r=>[r[0],r.slice(1).join(sep).trim()])}]
 }
 const decks=groups.map(d=>{
  const seen=new Set(),cards=[];
  for(const v of d.cards){
   const c=Array.isArray(v)?card(v[0],v[1]):card(v?.front??v?.term,v?.back??v?.definition,v||{});
   if(!c.front||!c.back){skip++;continue}
   const id=JSON.stringify([c.front,c.back]);
   if(seen.has(id)){dupes++;continue}seen.add(id);cards.push(c)
  }
  return deck(d.name||d.deckName,cards,d.history)
 }).filter(d=>d.cards.length);
 return {decks,skip,dupes}
}
function tableText(cards,sep){
 const quote=v=>v.includes(sep)||/["\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v;
 return cards.map(c=>[quote(c.front),quote(c.back)].join(sep)).join('\n')
}
function restoreLegacy(){
 const p='qa_flashcards_clean:',x=JSON.parse(localStorage.getItem(p+'lastDeck')||'null');
 if(!x?.raw)return;
 const data=JSON.parse(localStorage.getItem(p+'deck:'+x.deckId)||'{}').cardData||{};
 const d=parse(x.raw,'Tab').decks[0];if(!d)return;
 return deck(x.name,d.cards.map(c=>card(c.front,c.back,data[hashString(c.front+'\u241f'+c.back)])))
}
function rate(c,n){
 c.last=now();c.missed=n===0;
 if(n===0){c.missedCount++;c.stage=0}
 else{c.got++;c.stage=n===1?Math.max(1,c.stage-1):Math.min(6,c.stage+(n===3?2:1))}
 c.due=c.last+(n===0?600000:n===1?day/4:[0,1,3,7,14,30,60][c.stage]*day)
}
function distance(a,b){
 if(Math.abs(a.length-b.length)>2||a.length>180)return 99;
 let prev=Array.from({length:b.length+1},(_,i)=>i),older;
 for(let i=1;i<=a.length;i++){
  let cur=[i];for(let j=1;j<=b.length;j++){
   cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cur[j]=Math.min(cur[j],older[j-2]+1)
  }older=prev;prev=cur
 }return prev[b.length]
}
function check(input,answer,flex){
 let a=norm(input),opts=[norm(answer)];
 if(flex)opts.push(...answer.split(/[;,/]/).map(norm));
 if(!a)return 'wrong';
 if(opts.includes(a))return 'right';
 return opts.some(b=>b.length>=4&&distance(a,b)<=(b.length>=10?2:1))?'close':'wrong'
}

