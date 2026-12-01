import {flashcard} from './flashcards.js';
import * as store from './store.js';
import {esc,grade,selection,stamp,subjects,levels,modes} from './core.js';
import {icon} from './art.js';
const id=()=>crypto.randomUUID();
const opts=(values,current)=>values.map(v=>'<option '+(v===current?'selected':'')+'>'+esc(v)+'</option>').join('');
const safeImg=s=>typeof s==='string'&&/^(?:data:image\/(?:svg\+xml|png|jpeg|webp)[;,]|https:\/\/)/i.test(s);
export async function study(root,ctx,initial={}){
 const {bank,lessons,materials,attempts,activities,notify,go}=ctx;
 let prefs={subject:subjects[0],stage:'Teste',level:levels[0],mode:'Treinar',format:'Exercícios',topic:'Todos',...initial},session=null,draft=null,lessonTopic='',closed=false,busy=false;
 let lastInput=Date.now(),lastTick=Date.now(),timerRecord=null,activeSeconds=0,questionSeconds=0,saving=Promise.resolve(),writeError=null;
 const queue=fn=>{saving=saving.catch(()=>{}).then(fn).catch(e=>{writeError=e;notify('Falha ao salvar. '+e.message);throw e});saving.catch(()=>{});return saving};
 const persistDraft=()=>{if(!draft)return Promise.resolve();let snapshot=structuredClone(draft);return queue(()=>store.put('drafts',snapshot))};
 function tick(){let now=Date.now(),delta=Math.min(2000,now-lastTick)/1000;lastTick=now;if(!timerRecord||document.hidden||!document.hasFocus()||now-lastInput>60000)return;activeSeconds+=delta;if(session&&!draft?.submitted){questionSeconds+=delta;if(draft)draft.seconds=Math.floor(questionSeconds)}}
 function flushTime(){if(!timerRecord||activeSeconds<1)return;const seconds=Math.floor(activeSeconds);activeSeconds-=seconds;const record={...timerRecord,id:id(),at:stamp(),seconds};queue(()=>store.put('time',record))}
 function timing(subject,topic){tick();flushTime();timerRecord=subject?{id:id(),subject,topic,at:stamp()}:null;activeSeconds=0;questionSeconds=0;lastTick=Date.now();lastInput=Date.now()}
 const touched=()=>{lastInput=Date.now()};
 for(const e of ['pointerdown','keydown','scroll','pointermove'])document.addEventListener(e,touched,true);
 const beat=setInterval(tick,1000),sync=setInterval(flushTime,10000);
 const visibility=()=>{lastTick=Date.now();if(document.hidden){flushTime();if(draft)persistDraft()}};document.addEventListener('visibilitychange',visibility);
 let debounce;
 async function close(){closed=true;clearTimeout(debounce);clearInterval(beat);clearInterval(sync);for(const e of ['pointerdown','keydown','scroll','pointermove'])document.removeEventListener(e,touched,true);document.removeEventListener('visibilitychange',visibility);tick();flushTime();if(draft)await persistDraft();await saving}
 ctx.cleanup=close;
 const set=html=>{if(!closed)root.innerHTML=html};
 const pool=()=>bank.filter(q=>q.subject===prefs.subject&&q.stages?.includes(prefs.stage));
 function configure(){
  timing(null);session=null;draft=null;
  const topics=[...new Set([...pool().map(q=>q.topic),...lessons.filter(l=>l.subject===prefs.subject&&l.stages.includes(prefs.stage)).map(l=>l.topic)])];
  if(prefs.topic!=='Todos'&&!topics.includes(prefs.topic))prefs.topic='Todos';
  const pending=activities.filter(a=>a.status==='active').sort((a,b)=>b.at.localeCompare(a.at))[0];
  set('<div class="study-head"><h1>Estudar</h1><p class="muted">Escolha a disciplina e como quer praticar hoje.</p></div><section class="panel stack">'+
    (pending?'<div class="notice spread"><span>Atividade em andamento · '+esc(pending.subject)+' · '+esc(pending.mode)+'</span><button id="resume">Continuar atividade</button></div>':'')+
    '<div class="filters">'+[['subject','Disciplina',subjects],['stage','Avaliação',['Teste','Prova']],['level','Dificuldade',levels],...(prefs.mode==='Treinar'?[['format','Formato',['Exercícios','Flashcards']]]:[]),['topic','Assunto',['Todos',...topics]]].map(([k,label,vals])=>'<label>'+label+'<select data-pref="'+k+'">'+opts(vals,prefs[k])+'</select></label>').join('')+'</div><div class="subjects">'+modes.map((m,i)=>'<button class="subject s'+i+' '+(m===prefs.mode?'answer selected':'')+'" data-mode="'+m+'"><span class="glyph">'+icon(['book','pen','layers','clock'][i])+'</span><strong>'+m+'</strong><small>'+['Resumos e exemplos','Flashcards e exercícios','Repetição espaçada','Correção ao final'][i]+'</small></button>').join('')+'</div><div><button class="primary" id="start">Começar '+icon('arrow',17)+'</button></div></section>');
  root.querySelectorAll('[data-pref]').forEach(el=>el.onchange=()=>{prefs[el.dataset.pref]=el.value;configure()});
  root.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>{prefs.mode=el.dataset.mode;configure()});
  bind('#start',start);bind('#resume',()=>resume(pending));
 }
 function bind(sel,fn){const el=root.querySelector(sel);if(el)el.onclick=async()=>{if(busy)return;busy=true;el.disabled=true;try{await fn()}catch(e){notify(e.message)}finally{busy=false;el.disabled=false}}}
 async function reading(){
  const all=lessons.filter(l=>l.subject===prefs.subject&&l.stages.includes(prefs.stage)&&(prefs.topic==='Todos'||prefs.topic===l.topic));
  const chapters=prefs.stage==='Teste'?[7,8,9]:[10,11,12];
  const selected=Number((lessonTopic||all[0]?.topic||'').match(/\d+/)?.[0]);
  const files=materials.filter(m=>chapters.includes(Number(m.chapter))&&(!selected||selected===Number(m.chapter)));
  let lesson=all.find(l=>l.topic===lessonTopic)||all[0];lessonTopic=lesson?.topic||'Materiais';
  timing(prefs.subject,lessonTopic);
  set('<div class="study-head"><h1>'+esc(prefs.subject)+'</h1><p>Aprender · '+esc(prefs.stage)+'</p></div><section class="panel stack"><div class="spread"><h2>'+esc(lessonTopic)+'</h2><button id="back">Voltar</button></div>'+
   (lesson?'<label>Assunto<select id="readtopic">'+opts(all.map(l=>l.topic),lessonTopic)+'</select></label><p class="wrap">'+esc(lesson.summary)+'</p><div class="notice wrap"><strong>Exemplo resolvido</strong><br>'+esc(lesson.example||'Consulte o material indicado pelo professor.')+'</div>':'')+
   (prefs.subject==='Inglês'?(files.length?files.map((m,i)=>'<article class="tile"><h3>'+esc(m.title)+'</h3><small>Capítulo '+esc(m.chapter)+'</small><p class="wrap">'+esc(m.text)+'</p>'+(m.path?'<button data-file="'+i+'">Abrir material</button>':'')+'</article>').join(''):'<div class="notice">Este capítulo aguarda o cadastro de materiais pelo professor.</div>'):'')+
   '<div><button class="primary" id="practice">Treinar este conteúdo</button></div></section>');
  bind('#back',configure);bind('#practice',()=>{prefs.mode='Treinar';if(lesson)prefs.topic=lessonTopic;return start()});
  const select=root.querySelector('#readtopic');if(select)select.onchange=()=>{lessonTopic=select.value;reading()};
  root.querySelectorAll('[data-file]').forEach(el=>el.onclick=async()=>{try{const url=await store.materialUrl(files[Number(el.dataset.file)].path);if(!/^(https?:|blob:|data:application\/pdf|data:image\/)/i.test(url))throw Error('Arquivo indisponível.');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.click()}catch(e){notify(e.message)}});
 }
 async function start(){
  if(prefs.mode==='Aprender'){lessonTopic=prefs.topic==='Todos'?'':prefs.topic;return reading()}
  let qs=selection(pool().filter(q=>(prefs.topic==='Todos'||q.topic===prefs.topic)&&q.level===prefs.level&&(prefs.mode!=='Treinar'||prefs.format!=='Flashcards'||flashcard(q))),attempts,prefs.mode);
  if(!qs.length){notify(prefs.mode==='Revisar erros'?'Nenhuma revisão pendente com esses filtros.':prefs.subject==='Inglês'?'O professor pode cadastrar questões para os capítulos desta avaliação.':'Nenhuma questão com esses filtros.');return}
  const a={id:id(),mode:prefs.mode,subject:prefs.subject,prefs:{...prefs},questions:qs.map(q=>q.id),status:'active',at:stamp()};
  await store.put('activities',a);activities.push(a);session=a;draft={id:a.id,index:0,response:'',submitted:false,attemptId:id(),results:[]};await persistDraft();showQuestion(true);
 }
 async function resume(a){
  const drafts=await store.list('drafts');session=a;prefs={...prefs,...a.prefs};draft=drafts.find(d=>d.id===a.id)||{id:a.id,index:0,response:'',submitted:false,attemptId:id(),results:[]};
  const recovered=attempts.find(t=>t.id===draft.attemptId);if(recovered&&!draft.submitted){draft.submitted=true;draft.response=recovered.response;draft.results.push(recovered);await persistDraft()}
  showQuestion(true);
 }
 function feedback(r){
  return '<article class="panel feedback '+(r.correct===false?'bad':'')+' stack"><h3>'+ (r.correct===null?'Aguardando correção do professor':r.correct?'Resposta correta':'Vamos rever a resposta')+'</h3><p class="wrap">'+esc(r.prompt)+'</p><p>Sua resposta · <b>'+esc(r.response)+'</b></p>'+
   (r.correct!==null?'<p>Resposta esperada · <b>'+esc(r.expected)+'</b></p>':'')+(r.mistake?'<p>'+esc(r.mistake)+'</p>':'')+'<p class="wrap">'+esc(r.explanation)+'</p>'+
   (r.steps?.length?'<ol>'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'')+
   [['Fórmula',r.formula],['Outro exemplo',r.example],['Dica',r.tip],['Comentário do professor',r.feedback]].filter(x=>x[1]).map(([k,v])=>'<p><b>'+k+'</b> · '+esc(v)+'</p>').join('')+'</article>';
 }
 function showQuestion(reset=false){
  const original=bank.find(q=>q.id===session.questions[draft.index]);const q=original&&prefs.mode==='Treinar'&&prefs.format==='Flashcards'?flashcard(original):original;
  if(!q){set('<section class="panel stack"><p>O professor retirou esta questão do banco.</p><button id="next">Continuar</button></section>');bind('#next',advance);return}
  if(reset){timing(q.subject,q.topic);questionSeconds=draft.seconds||0}
  const done=draft.submitted,exam=prefs.mode==='Simulado';
  const choices=q.options?.length&&!['match','order'].includes(q.type);
  set('<div class="study-head spread"><div><h1>'+esc(prefs.mode)+'</h1><p>'+esc(q.subject)+' / '+esc(q.topic)+'</p></div><button id="leave">Salvar e sair</button></div><section class="panel stack"><div class="spread"><b>Questão '+(draft.index+1)+' de '+session.questions.length+'</b><small>'+esc(q.level)+'</small></div><div class="bar"><i style="width:'+100*(draft.index+1)/session.questions.length+'%"></i></div><p class="question">'+esc(q.prompt)+'</p>'+
   (safeImg(q.image)?'<img class="qimage" src="'+esc(q.image)+'" alt="'+esc(q.imageAlt||'Ilustração da questão')+'">':'')+
   (choices?q.options.map((o,i)=>'<button class="answer '+(draft.response===o?'selected':'')+'" data-choice="'+i+'" '+(done?'disabled':'')+'><b>'+String.fromCharCode(65+i)+'</b>'+esc(o)+'</button>').join(''):'<label>Sua resposta<textarea id="response" rows="'+(['essay','open'].includes(q.type)?8:2)+'" '+(done?'readonly':'')+'>'+esc(draft.response)+'</textarea></label>'+(q.options?.length?'<p>'+q.options.map(esc).join(' · ')+'</p>':'')+'<small id="words"></small>')+
   (!done?'<div class="row"><button id="submit" class="primary">Registrar resposta</button><button id="clear">Limpar resposta</button></div>':'<div class="notice">'+(exam?'Resposta registrada. O gabarito será liberado ao concluir.':'Resposta registrada.')+'</div>')+'</section>'+
   (done&&!exam?feedback(draft.results.at(-1)):'')+'<div class="row heading">'+(done?'<button id="next" class="primary">'+(draft.index+1===session.questions.length?'Concluir atividade':'Próxima questão')+'</button>'+(!exam?'<button id="retry">Refazer questão</button>':''):'')+'<button id="restart">Reiniciar atividade</button></div>');
  root.querySelectorAll('[data-choice]').forEach(el=>el.onclick=()=>{draft.response=q.options[Number(el.dataset.choice)];persistDraft();showQuestion()});
  const input=root.querySelector('#response');if(input){const words=()=>root.querySelector('#words').textContent=(draft.response.trim().match(/\S+/g)||[]).length+' palavras';words();input.oninput=()=>{draft.response=input.value;words();clearTimeout(debounce);debounce=setTimeout(()=>persistDraft(),220)}}
  bind('#clear',async()=>{draft.response='';await persistDraft();showQuestion()});bind('#submit',submit);
  bind('#next',advance);bind('#retry',async()=>{draft.response='';draft.submitted=false;draft.attemptId=id();draft.seconds=0;await persistDraft();showQuestion(true)});
  bind('#leave',async()=>{await persistDraft();await go('home')});
  bind('#restart',async()=>{if(!confirm('Reiniciar esta atividade? As tentativas anteriores continuarão no histórico.'))return;await store.put('activities',{...session,status:'restarted'});session.status='restarted';await start()});
 }
 async function submit(){
  if(!draft.response.trim()){notify('Escolha ou escreva uma resposta.');return}
  const original=bank.find(q=>q.id===session.questions[draft.index]);const q=original&&prefs.mode==='Treinar'&&prefs.format==='Flashcards'?flashcard(original):original;tick();
  const r={id:draft.attemptId,questionId:q.id,subject:q.subject,topic:q.topic,prompt:q.prompt,response:draft.response,correct:grade(q,draft.response),mode:prefs.mode,activityId:session.id,at:stamp(),seconds:Math.round(questionSeconds),expected:q.answer,explanation:q.explanation,steps:q.steps,example:q.example,tip:q.tip,formula:q.formula,mistake:q.mistakes?.[draft.response]};
  await persistDraft();if(!attempts.some(a=>a.id===r.id)){await store.put('attempts',r);attempts.push(r)}
  draft.submitted=true;draft.results.push(r);await persistDraft();showQuestion();
 }
 async function advance(){
  if(draft.index+1<session.questions.length){draft.index++;draft.response='';draft.submitted=false;draft.attemptId=id();draft.seconds=0;await persistDraft();showQuestion(true);return}
  const finished={...session,status:'completed',at:stamp()};await store.put('activities',finished);Object.assign(session,finished);timing(null);
  const results=draft.results,graded=results.filter(r=>r.correct!=null);draft=null;session=null;
  set('<div class="study-head"><h1>Atividade concluída</h1><p>'+graded.filter(r=>r.correct).length+' de '+graded.length+' respostas objetivas corretas · '+results.filter(r=>r.correct==null).length+' para correção manual</p></div><div class="stack">'+results.map(feedback).join('')+'<div class="row"><button id="back">Escolher atividade</button><button id="review" class="primary">Refazer questões erradas</button></div></div>');
  bind('#back',configure);bind('#review',()=>{prefs.mode='Revisar erros';return start()});
 }
 if(initial.resume){const a=activities.find(a=>a.id===initial.resume&&a.status==='active');if(a)await resume(a);else configure()}else configure();
}