
const $=id=>document.getElementById(id),app=$('app'),modal=$('modal'),storage='qa.studio.2';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(a,l,c='',extra='')=>`<button type="button" class="${c}" data-a="${a}" ${extra}>${l}</button>`;
const glossary={
 'Mastered':'Three Good ratings in a row move a new card into Mastered. Easy gets it there sooner. Mastered cards still come back for review.',
 'Learning':'You’ve answered this card correctly, but it still needs practice. Hard brings it back in six hours.',
 'Missed':'Your last attempt was incorrect or you chose Again. A correct retry moves it back to Learning. Your earlier misses still count in Cards.',
 'Review today':'Includes new cards, cards you last missed and cards whose review time has arrived. Choose this under Study to practice them.',
 'Weakest first':'This changes the order of your selected cards. Missed cards come first. New cards, review dates and past mistakes help decide what comes next.',
 'New':'You haven’t studied this card yet.',
 'Starred':'You marked this card with a star. Stars stay until you remove them, even after you master the card.'
};
function info(term){
 return btn('info:'+term,'i','info','aria-label="Explain '+term+'" aria-haspopup="dialog"')
}
function explain(term){
 const terms=[term,...Object.keys(glossary).filter(k=>k!==term)];
 dialog('Study terms','<dl>'+terms.map(k=>'<dt>'+k+'</dt><dd>'+glossary[k]+'</dd>').join('')+'</dl>')
}
const examples=[
 ['Google Sheets or Excel','Put terms in column A and definitions in column B. Copy both columns together and paste below. Select Skip header row if you copied the column names. For a file, save the sheet as CSV first.','rosa\trose\naqua\twater\nvia\troad'],
 ['Quizlet','If your set offers Export, choose a tab between each term and definition and a new line between cards. Copy the exported text and paste below. A set link alone won’t import cards.','pax\tpeace\nrex\tking\nurbs\tcity'],
 ['Type your own list','Put one card on each line. Separate the two sides with a spaced dash. Use three underscores for a blank in Write mode.','terra - land\nsol - sun\nGallia est ___ divisa - omnis'],
 ['CSV files','Separate the two sides with a comma. If either side contains a comma, put that side in double quotes. Choose Comma under Separator.','"amo, amare",to love\n"porto, portare","to carry, bring"']
];
function importHelp(){
 return '<details class="guide"><summary>How to import · Examples</summary><p>Use one row per card. Check the preview before saving. If a pair looks wrong, change the separator.</p>'+examples.map(([title,body,example],i)=>
 '<details name="examples"><summary>'+title+'</summary><p>'+body+'</p><textarea aria-label="'+title+' example" readonly id="example'+i+'">'+esc(example)+'</textarea><div class="copyrow">'+btn('example:'+i,'Copy example')+'<span role="status"></span></div></details>').join('')+
 '<details name="examples"><summary>Restore a Studio backup</summary><p>Choose the JSON file you downloaded from Export. Save it as a new deck or restore all decks to keep your scores, stars and review dates. Existing decks stay in place.</p></details></details>'
}
async function copyExample(i,b){
 const field=$('example'+i),status=b.nextElementSibling;
 try{await navigator.clipboard.writeText(field.value);status.textContent='Copied. Paste below.'}
 catch{field.focus();field.select();status.textContent='Example selected. Choose Copy.'}
}

const select=(id,l,values,v)=>`<div class="field"><div class="fieldname"><label for="${id}">${l}</label>${id==="order"?info("Weakest first"):["pool","filter"].includes(id)?info(glossary[v]?v:"Review today"):""}</div><select id="${id}">${values.map(x=>`<option ${x==v?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`;
const modes=['Flashcards','Match','Choice','Write','Mixed'];
const icons=['M7 7h21v16H7z M4 19H2V3h21v2 M12 15h11','M3 4h10v8H3z M19 4h10v8H19z M3 17h10v8H3z M19 17h10v8H19z','M3 6l2 2 4-5 M13 6h15 M3 15h5 M13 15h15 M3 23h5 M13 23h15','M4 24l2-7L22 1l5 5-16 16z M19 4l5 5 M15 25h14','M2 6h5c8 0 8 16 16 16h6m-5-5 5 5-5 5 M2 22h5c8 0 8-16 16-16h6m-5-5 5 5-5 5'].map(p=>`<svg aria-hidden="true" viewBox="0 0 32 29"><path d="${p}"/></svg>`);
const note='Decks and progress are saved only in this browser. Clearing browser data can erase them. Download a backup to keep your work or switch devices.';
let db,d,tab='Study',g=null,tick,toastTimer,query='',filter='All cards',shown=50;
const p={mode:'Flashcards',pool:'All cards',dir:'Term first',order:'Weakest first',count:'10',pairs:'6',layout:'Two columns',clock:'Stopwatch',faces:'Face up',choices:'4',spelling:'Suggest corrections',flex:'Any listed meaning'};
try{db=JSON.parse(localStorage.getItem(storage));if(!db){const old=restoreLegacy();if(old)db={decks:[old]}}}catch{$('warning').hidden=false}
if(!db?.decks?.length)db={decks:[deck('Latin essentials',parse(sample).decks[0].cards,[],true)]};
d=db.decks.find(x=>x.id===db.active)||db.decks[0];
Object.assign(p,db.prefs||{});
function save(){db.active=d.id;db.prefs=p;try{localStorage.setItem(storage,JSON.stringify(db));$('warning').hidden=true;return true}catch{$('warning').hidden=false;return false}}
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3600)}
function dialog(title,body){modal.innerHTML=`<div class="line"><h2 id="mt">${title}</h2>${btn('close','×','x','aria-label="Close"')}</div>${body}`;if(!modal.open)modal.showModal();modal.scrollTop=0}
function pick(x){d=x;tab='Study';p.pool='All cards';query='';filter='All cards';shown=50;modal.close();save();home()}
const pool=(f=p.pool)=>d.cards.filter(filters[f]),pct=(a,b)=>b?Math.round(100*a/b)+'%':'—',date=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric'});
function home(){
 clearInterval(tick);g=null;document.body.classList.remove('playing');
 const n=pool('Mastered').length;
 app.innerHTML=`<aside>
 <div class="painting"><div><small>${d.demo?'Sample deck':'Current deck'}</small>
 <h2>${esc(d.name)}</h2><span>${d.cards.length} cards</span></div></div>
 <div class="ledger"><div class="line"><b>Mastered ${info('Mastered')}</b><b>${n} / ${d.cards.length}</b></div>
 <progress value="${n}" max="${d.cards.length}"></progress>
 <div class="stats">${['New','Learning','Missed','Starred'].map(f=>btn('pool:'+f,`<strong>${pool(f).length}</strong>${f}`)).join('')}</div>
 <div class="row">${btn('import','Import list','gold')}${btn('export','Export','gold')}</div></div></aside>
 <section><nav>${['Study','Cards','Progress'].map(t=>btn('tab:'+t,t,tab===t?'current':'')).join('')}</nav><div id="pane"></div></section>`;
 if(tab==='Study')setup();else if(tab==='Cards')cardsPage();else progressPage()
}
function setup(){
 const m=p.mode,match=m==='Match',write=['Mixed','Write'].includes(m),n=pool().length;
 $('pane').innerHTML=`<h1>Study session</h1><div class="vine"></div>
 <div class="modes">${modes.map((x,i)=>btn('mode:'+x,icons[i]+x,'','aria-pressed="'+(x===m)+'"')).join('')}</div>
 <p class="caption">${['Flip each card and rate how well you knew it.','Pair each term with its definition.','Choose the correct answer from your deck.','Type the missing answer. Use ___ in a term to make a sentence with a blank.','Rotate between flashcards, multiple choice and written answers.'][modes.indexOf(m)]}</p>
 <div class="grid">
 ${select('pool','Study',Object.keys(filters),p.pool)}
 ${select('count','Cards per session',['5','10','15','20','30','50','100','All'],p.count)}
 ${select('order','Order',['Weakest first','Shuffle','Original order'],p.order)}
 ${match?select('pairs','Pairs per board',['3','4','5','6','8','10','12'],p.pairs)+select('layout','Board',['Two columns','Scattered'],p.layout)+select('clock','Timer',['Stopwatch','Off','30 seconds','60 seconds','90 seconds','120 seconds'],p.clock)+select('faces','Cards',['Face up','Memory game'],p.faces):select('dir','Direction',['Term first','Definition first','Both ways'],p.dir)}
 ${['Mixed','Choice'].includes(m)?select('choices','Answer choices',['2','3','4','5','6'],p.choices):''}
 ${write?select('spelling','Spelling',['Suggest corrections','Exact'],p.spelling)+select('flex','Accept',['Any listed meaning','Full answer'],p.flex):''}</div>
 <p class="caption">${n} available${p.pool==='Review today'?' · new, missed and due cards':''}${match?' · Final board may be smaller.':''}</p>
 ${n?btn('start','Start '+(match?'matching':'studying')+' &nbsp; →','primary wide'):btn('pool:All cards','No cards here · Show all cards','wide')}
 <p id="issue" role="alert"></p>`;
 $('pane').querySelectorAll('select').forEach(el=>el.onchange=()=>{p[el.id]=el.value;save();setup();$(el.id).focus()})
}
function cardsPage(){
 $('pane').innerHTML=`<div class="line"><h2>Cards</h2>${btn('add','+ Add card','primary')}${btn('rename','Rename')}</div>
 <div class="grid"><label>Search<input id="query" value="${esc(query)}" placeholder="Term or definition"></label>${select('filter','Show',Object.keys(filters),filter)}</div><div id="rows"></div>`;
 $('query').oninput=()=>{query=$('query').value;shown=50;renderRows()};$('filter').onchange=()=>{filter=$('filter').value;shown=50;cardsPage();$('filter').focus()};renderRows()
}
function star(c,i){return btn('star:'+i,c.star?'★':'☆','star',`aria-label="Star ${esc(c.front)}" aria-pressed="${c.star}"`)}
function renderRows(){
 let items=d.cards.map((c,i)=>[c,i]).filter(([c])=>filters[filter](c)&&norm(c.front+' '+c.back).includes(norm(query)));
 $('rows').innerHTML=`<p>${items.length} cards</p>`+items.slice(0,shown).map(([c,i])=>`<article>${star(c,i)}<div><b>${esc(c.front)}</b><div>${esc(c.back)}</div><small>${level(c)} · ${c.got} correct · ${c.missedCount} missed${c.due?' · '+(c.due<=now()?'Due now':'Review '+date(c.due)):''}</small></div>${btn('edit:'+i,'Edit','link')}</article>`).join('')+(shown<items.length?btn('more','Show more','wide'):'')
}
function progressPage(){
 const tries=d.cards.reduce((a,c)=>a+c.got+c.missedCount,0),got=d.cards.reduce((a,c)=>a+c.got,0);
 $('pane').innerHTML=`<h2>Deck progress</h2><p>${pct(got,tries)} correct · ${tries} attempts · ${pool('Review today').length} to review today ${info('Review today')}</p>
 ${['Mastered','Learning','Missed','New'].map(f=>`<div class="line"><b>${f} ${info(f)}</b><progress value="${pool(f).length}" max="${d.cards.length}"></progress>${pool(f).length}</div>`).join('')}
 <p>A miss schedules another review in ten minutes. Outside Match, you get one retry during the session too.</p>
 ${btn('pool:Missed','Practice missed')}&nbsp; ${btn('pool:Review today','Review today','primary')}
 <h3>Recent sessions</h3>${d.history.slice(-10).reverse().map(h=>`<article>${date(h.date)} <b>${esc(h.mode)}</b><span>${h.right}/${h.total} · ${h.seconds}s</span></article>`).join('')||'Finish a session to see your results here.'}
 <p>${btn('reset','Reset deck progress','link')}</p>`
}
function shelf(){dialog('My decks',`<p>${note}</p><div class="row">${btn('import','Import list','primary')}${btn('new','New deck')}${btn('export','Export')}</div>`+db.decks.map((x,i)=>`<article>${btn('pick:'+i,esc(x.name)+' · '+x.cards.length,'link')} ${x===d?'Open':''}${db.decks.length>1?btn('delete:'+i,'Delete','link'):''}</article>`).join(''))}
function edit(i,create=false){
 let c=d.cards[i];
 dialog(create?'New deck':c?'Edit card':'Add a card',`<form id="editor">${create?'<label>Deck name<input required id="title"></label>':''}<label>Term<textarea required id="front">${esc(c?.front)}</textarea></label><label>Definition<textarea required id="back">${esc(c?.back)}</textarea></label><div class="line"><button class="primary">Save card</button>${c&&d.cards.length>1?btn('remove:'+i,'Delete card','link'):''}</div><p id="err"></p></form>`);
 $('editor').onsubmit=e=>{e.preventDefault();let x=card($('front').value,$('back').value,c);if(!x.front||!x.back)return;
 if(create){db.decks.push(deck($('title').value,[x]));pick(db.decks.at(-1));tab='Cards';home();return}
 if(d.cards.some(v=>v!==c&&v.front===x.front&&v.back===x.back))return $('err').textContent='That card already exists.';
 if(c)d.cards[i]=x;else d.cards.unshift(x);query='';filter='All cards';save();modal.close();home()}
}


let incoming=[];
function importer(){
 dialog('Import list',`<p class="notice">${note}</p>${importHelp()}
 <label>Deck name<input id="name" placeholder="Use file name or enter a title"></label>
 <label>Open a CSV, TSV, TXT or JSON file<input id="file" type="file" accept=".csv,.tsv,.txt,.json,text/plain"></label>
 <label>Or paste a list here<textarea id="raw" placeholder="One pair per line&#10;amo → to love&#10;terra → land"></textarea></label>
 <div class="grid">${select('sep','Separator',Object.keys(separators),'Auto')}<label class="check"><input type="checkbox" id="head"> Skip header row</label></div>
 <div id="preview" role="status"></div><div class="row">${btn('accept','Save as new deck','primary','disabled')}${btn('merge','Add to current deck','','disabled')}</div>`)
 const preview=()=>{
  incoming=[];let result='';
  try{
   const {decks,skip,dupes}=parse($('raw').value,$('sep').value,$('head').checked);incoming=decks;
   const n=decks.reduce((a,x)=>a+x.cards.length,0);
   result=`<p>${n} ${n===1?"card":"cards"} · ${skip} incomplete · ${dupes} ${dupes===1?"duplicate":"duplicates"}</p>`;
   if(n)result+=decks.length>1?esc(decks.map(x=>x.name).join(' · ')):decks[0].cards.slice(0,3).map(x=>`<div>${esc(x.front)} → ${esc(x.back)}</div>`).join('');
  }catch(e){result=esc(e.message)}
  $('preview').innerHTML=result;
  let b=modal.querySelector('[data-a=accept]');b.disabled=!incoming.length;b.textContent=incoming.length>1?'Restore '+incoming.length+' decks':'Save as new deck';
  modal.querySelector('[data-a=merge]').disabled=incoming.length!==1;
 };
 for(const id of ['raw','sep','head'])$(id).oninput=preview;
 $('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;
 try{$('sep').value=/\.csv$/i.test(f.name)?'Comma':/\.tsv$/i.test(f.name)?'Tab':'Auto';$('raw').value=await f.text();preview();$('name').value=incoming.length===1&&incoming[0].name!=='Untitled deck'?incoming[0].name:f.name.replace(/\.[^.]+$/,'')}catch{$('preview').textContent='Could not read this file.'}}
}
function accept(merge){
 if(!incoming.length)return;
 if(merge){
  const keys=new Set(d.cards.map(c=>JSON.stringify([c.front,c.back]))),add=incoming[0].cards.filter(c=>!keys.has(JSON.stringify([c.front,c.back])));
  d.cards.push(...add);pick(d);toast(add.length+' new cards added. Existing cards kept.');return
 }
 if(incoming.length===1&&$('name').value.trim())incoming[0].name=$('name').value.trim();
 for(const x of incoming){
  let base=x.name,i=2;
  while(db.decks.some(v=>v.name===x.name))x.name=base+' ('+(i++)+')';
  db.decks.push(x)
 }pick(incoming[0])
}
function exporter(){
 dialog('Export & backup',`<h3>${esc(d.name)}</h3>${select('subset','Include',Object.keys(filters),'All cards')}
 <p>Share just the terms and definitions. TSV works with spreadsheets and Quizlet imports.</p>
 <div class="row">${btn('copy','Copy list')+btn('tsv','Save TSV')+btn('csv','Save CSV')}</div>
 <textarea id="manual" aria-label="List to copy" readonly hidden></textarea><p id="copyStatus" role="status"></p>
 <hr><h3>Keep your progress</h3><p>Save a JSON backup with every card, star, review date and session result. Open it through Import list on any device.</p>
 <div class="row">${btn('backup','This deck')+btn('all','Back up all decks','primary')}</div>`)
}
async function output(a){
 const full=['backup','all'].includes(a),items=pool($('subset').value);
 if(!items.length&&!full){$('copyStatus').textContent='No cards in this selection.';return}
 $('manual').hidden=true;$('copyStatus').textContent='';
 const data=full?JSON.stringify({version:2,decks:a==='all'?db.decks:[d]}):tableText(items,a==='csv'?',':'\t');
 if(a==='copy'){
  try{await navigator.clipboard.writeText(data);$('copyStatus').textContent=items.length+' cards copied.'}
  catch{$('manual').hidden=false;$('manual').value=data;$('manual').select();$('copyStatus').textContent='Copy the selected list.'}return
 }
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:full?'application/json':'text/plain;charset=utf-8'}));
 link.download=(a==='all'?'Flashcard Studio':d.name.replace(/[\\/:*?"<>|]/g,'-'))+'.'+(full?'json':a);document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function start(cards){
 let q=cards||pool();
 if(!q.length)return home();
 if(p.order!=='Original order')q=shuffle(q);
 const weight=c=>c.missed?-10:fresh(c)?0:(c.due<=now()?1:10)+c.stage-c.missedCount/(1+c.got+c.missedCount);
 if(p.order==='Weakest first')q.sort((a,b)=>weight(a)-weight(b));
 if(!cards&&p.count!=='All')q=q.slice(0,+p.count);
 g={q,started:now(),total:0,right:0,miss:new Set(),retried:new Set(),size:q.length,done:0,mode:p.mode};
 document.body.classList.add('playing');window.scrollTo(0,0);next()
}
function frame(content,label){
 app.innerHTML=`<section class="session"><div class="line"><b>${esc(d.name)}</b><span>${label}</span>${btn('end','End session','link')}</div><progress value="${g.done}" max="${g.size}"></progress>${content}</section>`
}
function next(){
 if(!g.q.length)return finish();
 if(g.mode==='Match')return board();
 const c=g.c=g.q.shift();
 g.side=p.dir==='Definition first'||(p.dir==='Both ways'&&Math.random()<.5)?'back':'front';
 g.other=g.side==='front'?'back':'front';
 g.modeNow=g.mode==='Mixed'?['Flashcards','Choice','Write'][g.total%3]:g.mode;
 g.flipped=g.hinted=g.graded=false;
 if(g.modeNow==='Write'&&c.front.includes('___')){g.side='front';g.other='back'}
 g.answer=c[g.other];g.prompt=c[g.side];
 if(g.modeNow==='Choice'){
  const excluded=new Set(d.cards.filter(x=>norm(x[g.side])===norm(g.prompt)).map(x=>norm(x[g.other])));
  let opts=new Map();
  for(const x of shuffle(d.cards)){let v=x[g.other];if(!excluded.has(norm(v)))opts.set(norm(v),v);if(opts.size>=+p.choices-1)break}
  g.opts=shuffle([...opts.values(),g.answer]);if(g.opts.length<2)g.modeNow='Write'
 }
 question()
}
function turnCard(){
 const card=$('turn');
 if(!card)return;
 g.flipped=!g.flipped;
 card.setAttribute('aria-pressed',String(g.flipped));
 card.firstElementChild.setAttribute('aria-hidden',String(g.flipped));
 card.lastElementChild.setAttribute('aria-hidden',String(!g.flipped));
 if(document.activeElement===$('reveal'))card.focus({preventScroll:true});
 $('reveal').hidden=g.flipped;
 $('grading').hidden=!g.flipped;
}
function question(){
 let flash=g.modeNow==='Flashcards';
 const mark=star(g.c,d.cards.indexOf(g.c));
 const label=g.side==='front'?'Term':'Definition';
 let body=flash?`<div class="cardstage">${mark}
 <button type="button" class="flip" id="turn" data-a="flip" aria-pressed="false">
 <span class="face"><small>${label}</small><strong>${esc(g.prompt)}</strong><small>Tap to flip</small></span>
 <span class="face reverse" aria-hidden="true"><small>Answer</small><strong>${esc(g.answer)}</strong><small>${esc(g.prompt)}</small></span>
 </button></div>`:`<div class="prompt"><div class="line"><small>${label}</small>${mark}</div><h2>${esc(g.prompt)}</h2></div>`;
 if(flash)body+='<div class="turn-actions">'+btn('flip','Show answer · Space','primary wide','id="reveal"')+'<div id="grading" hidden>'+`<div class="ratings">${['Again','Hard','Good','Easy'].map((v,i)=>btn('rate:'+i,v+'<small>'+['10 min','6 hours',[1,3,7,14,30,60,60][g.c.stage]+(g.c.stage?' days':' day'),[3,7,14,30,60,60,60][g.c.stage]+' days'][i]+'</small>',i===2?'primary':'')).join('')}</div><p>Rate with 1–4</p>`+'</div></div>';
 else if(g.modeNow==='Choice')body+=`<div class="grid">${g.opts.map((v,i)=>btn('choice:'+i,(i+1)+'. '+esc(v))).join('')}</div>`;
 else body+=`<form id="write"><label>Missing ${g.prompt.includes('___')?'word':g.other==='back'?'definition':'term'}<input id="typed" required autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"></label><div class="row">${btn('hint','Hint')}${btn('give','Show answer')}<button class="primary">Check</button></div><p id="hint" role="status"></p></form>`;
 frame(body+'<div id="feedback" role="status"></div>',g.modeNow+' · '+(g.done+1)+' / '+g.size);
 if($('write')){$('typed').focus();$('write').onsubmit=e=>{e.preventDefault();typed()}}
}
function record(c,n,retry=true){
 rate(c,n);g.total++;if(n)g.right++;else{
  g.miss.add(c);if(retry&&!g.retried.has(c)){g.retried.add(c);g.q.splice(3,0,c);g.size++}
 }save()
}
function answer(n,tried='',manual=false){
 if(g.graded)return;g.graded=true;record(g.c,n);g.done++;
 if(manual)return next();
 let f=$('feedback');document.querySelector('.session progress').value=g.done;$('write')?.remove();document.querySelector('.session .grid')?.remove();
 f.innerHTML=`<p class="${n?'right':'wrong'}">${n?'Correct':tried?'Your answer was “'+esc(tried)+'”':'Review this card'}<br><b>${esc(g.answer)}</b></p>${btn('next','Continue →','primary wide')}`;
 f.querySelector('button').focus()
}
function typed(){
 const input=$('typed'),v=input.value.trim();if(!v)return;
 const result=check(v,g.answer,p.flex==='Any listed meaning'&&g.other==='back');
 if(result==='close'&&p.spelling==='Suggest corrections'&&!g.hinted){
  g.hinted=true;$('hint').textContent='Almost. Check your spelling. Try “'+g.answer+'”.';input.select();return
 }
 answer(result==='right'?(g.hinted?1:2):0,v)
}
function board(){
 clearInterval(tick);
 let set=[],left=[],fs=new Set(),bs=new Set();
 for(const c of g.q){
  if(set.length>=+p.pairs||fs.has(norm(c.front))||bs.has(norm(c.back)))left.push(c);
  else{set.push(c);fs.add(norm(c.front));bs.add(norm(c.back))}
 }
 g.q=left;g.board=set;g.bad=new Set();g.matched=new Set();g.first=null;g.lock=false;
 let side=s=>shuffle(set.map((c,i)=>({v:c[s],i,s})));
 let a=side('front'),b=side('back'),scatter=p.layout==='Scattered';
 if(!scatter&&a.length>1&&a.every((t,i)=>t.i===b[i].i))b.push(b.shift());
 g.second=null;
 g.tiles=scatter?shuffle(a.concat(b)):a.flatMap((t,i)=>[t,b[i]]);
 frame(`<div class="line"><h2>Match pairs</h2><b id="time"></b></div><div class="tiles ${scatter?'scatter':''}">${g.tiles.map((t,i)=>btn('tile:'+i,'','tile')).join('')}</div><p id="result" role="status">Select a term and its definition.</p>`,(g.done)+' / '+g.size);
 paintTiles();let begin=now(),duration=parseInt(p.clock);
 const time=()=>{
  const s=Math.floor((now()-begin)/1000);
  if(p.clock!=='Off')$('time').textContent=(duration?Math.max(0,duration-s):s)+'s';
  if(duration&&s>=duration){
   for(let i=0;i<set.length;i++)if(!g.matched.has(i)){if(!g.bad.has(i)){record(set[i],0,false);g.bad.add(i)}g.done++}
   boardEnd('Time is up')
  }
 };time();tick=setInterval(time,250)
}
function paintTiles(){
 document.querySelectorAll('.tile').forEach((el,j)=>{
  let t=g.tiles[j],done=g.matched.has(t.i),up=g.first===j||g.second===j;
  el.disabled=done;el.className='tile '+(done?'right':up&&g.lock?'wrong':'');
  el.setAttribute('aria-pressed',String(up));
  el.innerHTML=done?'✓ '+esc(t.v):!up&&p.faces==='Memory game'?'? '+(j+1):`<small>${t.s==='front'?'Term':'Definition'}</small>${esc(t.v)}`
 })
}
function tile(i){
 if(g.lock||g.finished||g.matched.has(g.tiles[i].i))return;
 let t=g.tiles[i],f=g.tiles[g.first];
 if(!f||i===g.first){g.first=f?null:i;paintTiles();return}
 if(t.s===f.s&&p.faces==='Face up'){g.first=i;paintTiles();return}
 if(f.i===t.i){
  g.first=null;g.matched.add(t.i);g.done++;if(!g.bad.has(t.i))record(g.board[t.i],2,false);
  paintTiles();$('result').textContent='Matched!';document.querySelector('.session progress').value=g.done;
  if(g.matched.size===g.board.length)boardEnd('Board complete')
 }else{
  if(f.s!==t.s)for(const j of [f.i,t.i])if(!g.bad.has(j)){record(g.board[j],0,false);g.bad.add(j)}
  g.lock=true;g.second=i;paintTiles();$('result').textContent='Try another pair.';
  const tiles=g.tiles;setTimeout(()=>{if(g?.tiles===tiles&&!g.finished){g.lock=false;g.first=g.second=null;paintTiles()}},750)
 }
}
function boardEnd(msg){
 clearInterval(tick);g.lock=true;g.second=g.first=null;
 document.querySelectorAll('.tile').forEach(b=>b.disabled=true);
 $('result').innerHTML=msg+' · '+(g.board.length-g.bad.size)+' clean pairs. '+btn('next',g.q.length?'Next board':'Results','primary')
}
function finish(){
 clearInterval(tick);if(!g.total)return home();if(g.finished)return;g.finished=true;
 const h={date:now(),mode:g.mode,right:g.right,total:g.total,seconds:Math.round((now()-g.started)/1000)};
 d.history.push(h);d.history=d.history.slice(-200);save();
 frame(`<h1>Session results</h1><div class="vine"></div><h2>${pct(h.right,h.total)} correct</h2><p>${h.right} of ${h.total} · ${h.seconds} seconds · ${g.miss.size} missed at least once</p>
 <div class="row">${g.miss.size?btn('retry','Practice mistakes','primary'):''}${btn('again','Study again')+btn('home','Done')}</div>
 ${[...g.miss].map(c=>`<article>${star(c,d.cards.indexOf(c))}<b>${esc(c.front)}</b><span>${esc(c.back)}</span></article>`).join('')}`,esc(g.mode));
 document.querySelector('[data-a=end]').textContent='Back to deck'
}


document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
 const [a,v]=b.dataset.a.split(':'),i=Number(v);
 switch(a){
 case 'example':copyExample(i,b);break;
 case 'info':explain(v);break;
 case 'close':modal.close();break;
 case 'shelf':shelf();break;
 case 'new':edit(-1,true);break;
 case 'pick':pick(db.decks[i]);break;
 case 'delete':if(confirm('Delete '+db.decks[i].name+' and its study history from this browser?')){let old=db.decks.splice(i,1)[0];pick(old===d?db.decks[0]:d);shelf()}break;
 case 'rename':{dialog('Rename deck','<form id="renamer"><label>Deck name<input id="newname" required value="'+esc(d.name)+'"></label><p><button class="primary">Save name</button></p></form>');$('renamer').onsubmit=e=>{e.preventDefault();const name=$('newname').value.trim();if(name){d.name=name;d.demo=false;save();modal.close();home()}};break}
 case 'remove':if(confirm('Delete this card?')){d.cards.splice(i,1);modal.close();save();home()}break;
 case 'reset':if(confirm('Clear scores and review dates for this deck? Cards and stars will stay.')){d.cards=d.cards.map(x=>card(x.front,x.back,{star:x.star}));d.history=[];save();home()}break;
 case 'add':case 'edit':edit(i);break;
 case 'star':{let c=d.cards[i];c.star=!c.star;save();if(g){b.textContent=c.star?'★':'☆';b.setAttribute('aria-pressed',String(c.star))}else home();break}
 case 'tab':tab=v;home();break;
 case 'pool':p.pool=v;tab='Study';save();home();break;
 case 'mode':p.mode=v;save();setup();break;
 case 'more':shown+=50;renderRows();break;
 case 'import':importer();break;
 case 'accept':case 'merge':accept(a==='merge');break;
 case 'export':exporter();break;
 case 'all':case 'backup':case 'tsv':case 'csv':case 'copy':output(a);break;
 case 'start':case 'again':start();break;
 case 'flip':turnCard();break;
 case 'hint':g.hinted=true;$('hint').textContent=Array.from(g.answer).map((x,j)=>j&&/\p{L}|\p{N}/u.test(x)?'＿':x).join('');$('typed').focus();break;
 case 'give':answer(0);break;
 case 'rate':answer(i,'',true);break;
 case 'choice':answer(g.opts[i]===g.answer?2:0,g.opts[i]);break;
 case 'tile':tile(i);break;
 case 'next':next();break;
 case 'retry':start([...g.miss]);break;
 case 'end':if(!g.finished){finish();break}
 case 'home':home();break
 }
});
document.addEventListener('keydown',e=>{
 if(!g||modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){g.finished?home():finish();return}
 if(g.finished||g.graded||e.target.tagName==='INPUT')return;
 let i=+e.key-1;
 if(g.modeNow==='Flashcards'){
 if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();turnCard()}
 if(g.flipped&&i>=0&&i<4)answer(i,'',true)
 }else if(g.modeNow==='Choice'&&i>=0&&i<g.opts.length)answer(g.opts[i]===g.answer?2:0,g.opts[i])
});
home();

