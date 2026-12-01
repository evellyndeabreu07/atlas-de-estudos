import {students,addStudent,saveStudent,list,put,remove,clearProgress,upload,materialUrl} from './store.js';
import {questions} from './bank.js';

const subjects = ['Português','Matemática','Geografia','Inglês','Redação'];
const defaults = {id:'calendar',minutes:35,breakMinutes:10,start:'2026-11-30',exams:{'Português':'2026-12-14','Redação':'2026-12-14','Geografia':'2026-12-15','Matemática':'2026-12-16','Inglês':'2026-12-17'}};
const sections = {overview:'Visão geral', students:'Alunos',content:'Conteúdo',tasks:'Planejamento',reports:'Relatórios'};
const types={choice:'Múltipla escolha',boolean:'Verdadeiro ou falso',gap:'Lacunas',match:'Associação',order:'Ordenação',number:'Resposta numérica',text:'Interpretação de texto',image:'Interpretação de imagem',essay:'Redação',open:'Discursiva'};
const esc = value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const options=(values,selected)=>values.map(value=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(value)}</option>`).join('');
const btn=(action,label,id='',style='')=>`<button type="button" class="td-button ${style}" data-action="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
const label=(title,field)=>`<label>${esc(title)}${field}</label>`;
const input=(name,value='',type='text',attrs='')=>`<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}>`;
const area=(name,value='',required=false)=>`<textarea rows="3" name="${name}" ${required?'required':''}>${esc(value)}</textarea>`;
const select=(name,values,selected)=>`<select name="${name}">${options(values,selected)}</select>`;
const card=(title,body)=>`<section class="td-card"><h2>${esc(title)}</h2>${body}</section>`;
const empty=message=>`<p class="td-empty">${esc(message)}</p>`;
const table=(cols,rows,message='Nenhum registro neste recorte.')=>rows.length?`<div class="td-overflow"><table><thead><tr>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty(message);
const fieldset=(body)=>`<div class="td-fields">${body}</div>`;
const submit=(title)=>`<button class="td-button td-primary" type="submit">${esc(title)}</button>`;
const seconds=n=>Number(n)||0;
const duration=n=>n<60?`${Math.round(n)} s`:n<3600?`${Math.round(n/60)} min`:`${Math.floor(n/3600)} h ${Math.floor((n%3600)/60)} min`;
const pct=(a,b)=>b?`${Math.round(100*a/b)}%`:'—';
const rateClass=(a,b)=>!b?'':100*a/b<50?'td-low':100*a/b<80?'td-mid':'td-high';
const stamp=value=>{const d=new Date(value);return Number.isNaN(+d)?'—':d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})};
const localDay=value=>{if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))return value;const d=new Date(value);return Number.isNaN(+d)?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dayText=d=>d?d.split('-').reverse().join('/'):'—';
const valStatus=a=>a.correct===true?'Acerto':a.correct===false?'Erro':'A corrigir';
const sortLast=(a,b)=>new Date(b.at)-new Date(a.at);
const groupBy=(items,key)=>{const groups=new Map();for(const item of items){const k=key(item);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(item)}return groups};
const sum=(items)=>items.reduce((n,r)=>n+seconds(r.seconds),0);
const countRight=items=>items.filter(a=>a.correct===true).length;
const graded=items=>items.filter(a=>typeof a.correct==='boolean');
const errorNotice=err=>String(err?.message||err);
const existing=new WeakMap();
async function renderTeacher(root,profile,section='overview'){
 if(profile?.role!=='teacher'&&profile?.role!=='professor'){root.textContent='Acesso exclusivo do professor.';return}
 existing.get(root)?.abort();
 const controller=new AbortController();existing.set(root,controller);
 const stylesheet=new URL('./teacher.css',import.meta.url).href;
 if(!document.querySelector('link[data-teacher-style]')){const link=document.createElement('link');link.rel='stylesheet';link.href=stylesheet;link.dataset.teacherStyle='1';document.head.append(link)}
 let roster=[],data={},content=[],materials=[],calendar=defaults;
 const filter={student:'',subject:'',topic:'',since:'',until:'',result:'',query:'',chapter:'7'};
 let edit=null,notice='',page=0,questionPage=0,busy=false,revision=0;
 const person=id=>roster.find(s=>s.id===id)?.name||'Aluno';
 const ids=()=>filter.student?[filter.student]:roster.map(s=>s.id);
 const selectedRoster=()=>`<select name="owner" required>${roster.map(p=>`<option value="${esc(p.id)}" ${filter.student===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`;
 const studentFilter=()=>label('Aluno',`<select data-filter="student"><option value="">Todos os alunos</option>${roster.map(p=>`<option value="${esc(p.id)}" ${p.id===filter.student?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`);
 function visible(kind){return (data[kind]||[]).filter(row=>!filter.student||row.owner===filter.student)}
 function inPeriod(row){const d=localDay(row.at||row.date);return (!filter.since||d>=filter.since)&&(!filter.until||d<=filter.until)}
 function within(kind){return visible(kind).filter(row=>inPeriod(row)&&(!filter.subject||row.subject===filter.subject)&&(!filter.topic||row.topic===filter.topic))}
 function filters(){const topics=[...new Set([...visible('attempts'),...visible('time')].filter(a=>!filter.subject||a.subject===filter.subject).map(a=>a.topic).filter(Boolean))].sort();return `<div class="td-filters">${studentFilter()}${label('Disciplina',`<select data-filter="subject"><option value="">Todas</option>${options(subjects,filter.subject)}</select>`)}${label('Assunto',`<select data-filter="topic"><option value="">Todos</option>${options(topics,filter.topic)}</select>`)}${label('De',`<input type="date" data-filter="since" value="${esc(filter.since)}">`)}${label('Até',`<input type="date" data-filter="until" value="${esc(filter.until)}">`)}${btn('clear-filters','Limpar filtros')}</div>`}
 function metric(name,value,cls=''){return `<div class="td-metric"><span>${esc(name)}</span><strong class="${cls}">${esc(value)}</strong></div>`}
 const pendingTasks=()=>visible('tasks').filter(t=>(!filter.subject||t.subject===filter.subject)&&inPeriod(t));
 function overview(){
 const attempts=within('attempts').sort(sortLast),timed=within('time'),marks=graded(attempts),right=countRight(marks);
 const allFirst=[...(data.attempts||[])].sort((a,b)=>new Date(a.at)-new Date(b.at));
 const first=graded([...groupBy(allFirst,a=>JSON.stringify([a.owner,a.questionId||a.prompt])).values()].map(rows=>rows[0]).filter(a=>attempts.includes(a)));
 const durations=attempts.filter(a=>Number.isFinite(Number(a.seconds))&&a.seconds!=null);
 const tasks=pendingTasks();
 const byDay=[...groupBy(marks,a=>localDay(a.at))].sort((a,b)=>a[0].localeCompare(b[0]));
 const evolution=byDay.length?`<div class="td-chart" aria-label="Aproveitamento por dia">${byDay.map(([day,items])=>{const r=countRight(items),n=items.length;return `<div><span>${dayText(day)}</span><div class="td-track"><b class="${rateClass(r,n)}" style="width:${100*r/n}%"></b></div><strong>${pct(r,n)}</strong></div>`}).join('')}</div>`:empty('A evolução aparece após a primeira resposta corrigida.');
 const breakdown=[...groupBy(marks,a=>JSON.stringify([a.subject,a.topic]))].map(([key,items])=>({parts:JSON.parse(key),n:items.length,right:countRight(items)})).sort((a,b)=>a.right/a.n-b.right/b.n);
 const studyBreakdown=(key)=>[...groupBy(timed,t=>t[key]||'Sem classificação')].map(([name,rows])=>[name,sum(rows)]).sort((a,b)=>b[1]-a[1]);
 const bySubject=studyBreakdown('subject');const total=sum(timed);
 const simulated=visible('activities').filter(a=>/simul/i.test(a.mode)&&inPeriod(a)&&(!filter.subject||a.subject===filter.subject));
 const simGroups=groupBy(attempts.filter(a=>/simul/i.test(a.mode)),a=>JSON.stringify([a.owner,a.activityId||localDay(a.at)]));
 return filters()+`<div class="td-metrics">${metric('Aproveitamento',pct(right,marks.length),rateClass(right,marks.length))}${metric('Tempo efetivo',duration(total))}${metric('Exercícios distintos',new Set(attempts.map(a=>a.questionId||a.prompt)).size)}${metric('Tentativas',attempts.length)}${metric('Acertos / erros',`${right} / ${marks.length-right}`)}${metric('Na primeira tentativa',pct(countRight(first),first.length))}${metric('Tempo médio por resposta',durations.length?duration(sum(durations)/durations.length):'—')}${metric('Tarefas pendentes / feitas',`${tasks.filter(t=>!t.done).length} / ${tasks.filter(t=>t.done).length}`)}</div><div class="td-pair">${card('Evolução do aproveitamento',evolution)}${card('Tempo por disciplina',bySubject.length?`<div class="td-chart">${bySubject.map(([s,n])=>`<div><span>${esc(s)}</span><div class="td-track"><b style="width:${total?100*n/total:0}%"></b></div><strong>${duration(n)}</strong></div>`).join('')}</div>`:empty('Sem tempo de estudo no período.'))}${card('Dificuldades por assunto',table(['Assunto','Disciplina','Acertos'],breakdown.map(a=>[esc(a.parts[1]),esc(a.parts[0]),`<span class="${rateClass(a.right,a.n)}">${pct(a.right,a.n)}</span> (${a.right}/${a.n})`])))}${card('Tempo por assunto',table(['Assunto','Tempo ativo'],studyBreakdown('topic').map(([s,n])=>[esc(s),duration(n)])))}${card('Resultados dos simulados',table(['Aluno','Data','Acertos','Situação'],[...simGroups.values()].map(rows=>{const a=rows[0],g=graded(rows);return [esc(person(a.owner)),esc(stamp(a.at)),`${countRight(g)}/${g.length} · ${pct(countRight(g),g.length)}`,simulated.some(s=>s.owner===a.owner&&s.id===a.activityId&&s.status==='completed')?'Concluído':'Registrado']})))}${card('Histórico de acesso',table(['Aluno','Entrada'],visible('access').filter(inPeriod).sort(sortLast).map(a=>[esc(person(a.owner)),esc(stamp(a.at))])))}</div>`;
 }

 function history(){
 const rows=within('attempts').sort(sortLast).filter(a=>!filter.result||valStatus(a)===filter.result);
 const start=page*20;
 return filters()+card('Histórico de respostas',`<div class="td-bar">${label('Resultado',`<select data-filter="result"><option value="">Todos</option>${options(['Acerto','Erro','A corrigir'],filter.result)}</select>`)}<div>${btn('csv','Exportar CSV')}${btn('print','Gerar PDF')}</div></div>`+table(['Aluno / data','Questão e resposta','Resultado','Avaliação'],rows.slice(start,start+20).map(a=>[`${esc(person(a.owner))}<small>${esc(stamp(a.at))}</small>`,`<strong>${esc(a.subject)} · ${esc(a.topic)}</strong><details><summary>${esc(a.prompt||a.questionId)}</summary><p>Resposta do aluno: ${esc(a.response)}</p>${a.expected?`<p>Resposta esperada: ${esc(a.expected)}</p>`:''}${a.feedback?`<p>Comentário: ${esc(a.feedback)}</p>`:''}</details>`,esc(valStatus(a)),`<button type="button" class="td-button" data-action="grade" data-id="${esc(a.id)}" data-owner="${esc(a.owner)}">Avaliar</button>`]))+pager(page,rows.length,20,'hist'));
 }
 function pager(cur,total,size,key){return total>size?`<div class="td-pages">${cur>0?btn(key+'-prev','Anterior'):''}<span>Página ${cur+1} de ${Math.ceil(total/size)} · ${total} registros</span>${(cur+1)*size<total?btn(key+'-next','Próxima'):''}</div>`:''}
 function studentView(){
 return card('Cadastrar aluno',`<form data-form="add-student">${fieldset(label('Nome',input('name','','text','required maxlength="100" autocomplete="off"'))+label('E-mail',input('email','','email','required autocomplete="off"'))+label('Senha inicial',input('password','','password','required minlength="8" autocomplete="new-password"')))}${submit('Cadastrar aluno')}</form>`)+card('Alunos cadastrados',table(['Nome','E-mail','Acompanhamento','Gerenciamento'],roster.map(s=>[esc(s.name),esc(s.email||'—'),btn('open-student','Ver desempenho',s.id),btn('rename','Editar nome',s.id)+btn('reset-progress','Limpar progresso',s.id,'td-danger')]),'Cadastre o primeiro aluno para acompanhar seus estudos.'))+card('Atividades em andamento',table(['Aluno','Atividade','Ação'],visible('activities').filter(a=>a.status==='active').map(a=>[esc(person(a.owner)),esc([a.mode,a.subject].filter(Boolean).join(' · ')),`<button type="button" class="td-button" data-action="restart" data-id="${esc(a.id)}" data-owner="${esc(a.owner)}">Reiniciar atividade</button>`])));
 }
 function taskView(){
 const tasks=pendingTasks().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 return card('Cronograma de estudos',`<form data-form="calendar">${fieldset(label('Início dos estudos',input('start',calendar.start,'date','required'))+label('Sessão (min)',input('minutes',calendar.minutes,'number','min="1" max="240" required'))+label('Intervalo (min)',input('breakMinutes',calendar.breakMinutes,'number','min="0" max="120" required')))}<h3>Datas das avaliações</h3>${fieldset(subjects.map((s,i)=>label(s,input('exam'+i,calendar.exams[s],'date','required'))).join(''))}${submit('Salvar cronograma')}</form>`)+card('Atribuir tarefa',roster.length?`<form data-form="task">${fieldset(label('Aluno',selectedRoster())+label('Disciplina',select('subject',subjects,subjects[0]))+label('Prazo',input('date',localDay(new Date()),'date','required')))}${label('Conteúdo ou instrução',input('title','','text','required maxlength="300"'))}${submit('Atribuir tarefa')}</form>`:empty('Cadastre um aluno para atribuir tarefas.'))+card('Tarefas atribuídas',studentFilter()+table(['Aluno','Conteúdo','Prazo','Situação','Ações'],tasks.map(t=>[esc(person(t.owner)),`${esc(t.title)}<small>${esc(t.subject)}</small>`,dayText(t.date),t.done?'Concluída':'Pendente',`<button class="td-button" data-action="edit-task" data-id="${esc(t.id)}" data-owner="${esc(t.owner)}">Editar</button><button class="td-button td-danger" data-action="delete-task" data-id="${esc(t.id)}" data-owner="${esc(t.owner)}">Excluir</button>`])));
 }
 function contentView(){
 const needle=filter.query.trim().toLocaleLowerCase('pt-BR');
 const matching=content.filter(q=>(!filter.subject||q.subject===filter.subject)&&(!needle||`${q.prompt} ${q.topic}`.toLocaleLowerCase('pt-BR').includes(needle)));
 return card('Banco de exercícios e flashcards',`<div class="td-bar">${btn('new-question','Criar exercício ou flashcard','','td-primary')}</div><form data-form="search">${fieldset(label('Disciplina',`<select data-filter="subject"><option value="">Todas</option>${options(subjects,filter.subject)}</select>`)+label('Buscar questão ou assunto',input('query',filter.query,'search'))+submit('Buscar'))}</form>`+table(['Questão','Tipo','Nível','Ações'],matching.slice(questionPage*12,questionPage*12+12).map(q=>[`${esc(q.prompt)}<small>${esc(q.subject)} · ${esc(q.topic)} · ${esc((q.stages||[]).join(' e '))}</small>`,esc(types[q.type]||q.type),esc(q.level),btn('edit-question','Editar',q.id)+btn('delete-question','Excluir',q.id,'td-danger')]))+pager(questionPage,matching.length,12,'bank'))+card('Materiais dos capítulos de Inglês',`<form data-form="material">${fieldset(label('Capítulo',select('chapter',['7','8','9','10','11','12'],filter.chapter))+label('Título',input('title','','text','required maxlength="160"')))}${label('Conteúdo do capítulo',area('text'))}${label('Material didático',`<input type="file" name="file" accept=".pdf,.txt,.png,.jpg,.jpeg,.webp">`)}${submit('Adicionar material')}</form>`+table(['Capítulo','Título','Ações'],materials.map(m=>[esc(m.chapter),`<details><summary>${esc(m.title)}</summary><p>${esc(m.text||'Material em anexo.')}</p></details>`,(m.path?btn('open-material','Abrir arquivo',m.id):'')+btn('delete-material','Excluir',m.id,'td-danger')]))); 
 }
 function questionForm(q){
 const stage=(s)=>`<label class="td-check"><input name="stages" value="${s}" type="checkbox" ${(q.stages||['Teste','Prova']).includes(s)?'checked':''}>${s}</label>`;
 return `<form data-form="question">${fieldset(label('Disciplina',select('subject',subjects,q.subject))+label('Assunto',input('topic',q.topic,'text','required'))+label('Nível',select('level',['Fácil','Intermediário','Difícil'],q.level)))}<fieldset class="td-stage"><legend>Avaliação</legend>${stage('Teste')}${stage('Prova')}</fieldset>${label('Formato',`<select name="type">${Object.entries(types).map(([k,v])=>`<option value="${k}" ${k===q.type?'selected':''}>${v}</option>`).join('')}</select>`)}${label('Atividade de Inglês (quando aplicável)',select('englishSkill',['','Tradução','Associação com imagem','Construção de frases','Interpretação textual','Gramática','Vocabulário'],q.englishSkill||''))}${label('Capítulo de Inglês',select('chapter',['','7','8','9','10','11','12'],q.chapter||''))}${label('Pergunta ou situação-problema',area('prompt',q.prompt,true))}${label('Alternativas ou elementos (um por linha)',area('options',(q.options||[]).join('\n')))}${label('Resposta esperada ou critérios de correção',area('answer',q.answer,true))}${label('Explicação da resposta',area('explanation',q.explanation,true))}${label('Resolução passo a passo (um passo por linha)',area('steps',(q.steps||[]).join('\n'),true))}${label('Erros comuns (uma alternativa e seu comentário por linha, separados por |)',area('mistakes',Object.entries(q.mistakes||{}).map(([k,v])=>`${k} | ${v}`).join('\n')))}${label('Exemplo complementar',area('example',q.example,true))}${label('Dica de memorização',area('tip',q.tip,true))}${label('Fórmula',input('formula',q.formula))}${label('Endereço da imagem',input('image',q.image))}${submit('Salvar questão')}</form>`;
 }
 function editor(){
 if(!edit)return '';
 let title='',body='';
 if(edit.kind==='question'){title=edit.item.id?'Editar questão':'Criar questão';body=questionForm(edit.item)}
 if(edit.kind==='grade'){const a=edit.item;title='Avaliar resposta';body=`<p>${esc(person(a.owner))} · ${esc(a.subject)} · ${esc(a.topic)}</p><h3>${esc(a.prompt)}</h3><blockquote>${esc(a.response)}</blockquote>${a.expected?`<p>Resposta esperada: ${esc(a.expected)}</p>`:''}<form data-form="grade">${label('Avaliação',`<select name="correct" required><option value="">Selecione</option><option value="yes" ${a.correct===true?'selected':''}>Correta</option><option value="no" ${a.correct===false?'selected':''}>Precisa revisar</option></select>`)}${label('Comentário ou correção para o aluno',area('feedback',a.feedback,true))}${submit('Salvar avaliação')}</form>`}
 if(edit.kind==='rename'){title='Editar aluno';body=`<form data-form="rename">${label('Nome',input('name',edit.item.name,'text','required maxlength="100"'))}${submit('Salvar nome')}</form>`}
 if(edit.kind==='task'){const t=edit.item;title='Editar tarefa';body=`<form data-form="edit-task">${label('Conteúdo',input('title',t.title,'text','required'))}${fieldset(label('Disciplina',select('subject',subjects,t.subject))+label('Prazo',input('date',t.date,'date','required'))+label('Situação',select('status',['Pendente','Concluída'],t.done?'Concluída':'Pendente')))}${submit('Salvar tarefa')}</form>`}
 return `<section class="td-card td-editor" tabindex="-1"><div class="td-bar"><h2>${esc(title)}</h2>${btn('cancel-edit','Fechar')}</div>${body}</section>`;
 }
 function paint(){
 if(controller.signal.aborted)return;
 const views={overview,students:studentView,content:contentView,tasks:taskView,reports:history};
 root.innerHTML=`<div class="td-shell"><header class="td-head"><div><p>Painel do professor</p><h1>${esc(sections[section]||sections.overview)}</h1></div></header><button class="td-button" data-action="refresh">Atualizar dados</button><div class="td-status" role="status">${esc(notice)}</div>${editor()}${!edit?(views[section]||overview)():''}</div>`;
 if(edit)root.querySelector('.td-editor')?.focus({preventScroll:true});
 }
 async function reload(){
 const token=++revision;const people=await students();
 const owned=section==='content'?[]:section==='tasks'?['tasks']:section==='students'?['activities']:section==='reports'?['attempts','time']:['attempts','time','activities','access','tasks'];
 const reports=await Promise.all(owned.map(async k=>[k,(await Promise.all(people.map(async p=>(await list(k,p.id)).map(row=>({...row,owner:p.id}))))).flat()]));
 let q=[],m=[],c=[];
 if(section==='content')[q,m]=await Promise.all([list('questions'),list('materials')]);
 if(section==='tasks')c=await list('settings');
 if(token!==revision||controller.signal.aborted)return;
 roster=people;data=Object.fromEntries(reports);materials=m;calendar={...defaults,...(c.find(x=>x.id==='calendar')||{}),exams:{...defaults.exams,...c.find(x=>x.id==='calendar')?.exams}};
 const merged=new Map(questions.map(item=>[item.id,item]));q.forEach(item=>merged.set(item.id,item));content=[...merged.values()].filter(item=>!item.hidden);paint();
 }
 function csv(){
 const rows=within('attempts').filter(a=>!filter.result||valStatus(a)===filter.result).sort(sortLast);
 const fields=['Aluno','Data','Disciplina','Assunto','Modo','Questão','Resposta','Resultado','Tempo (s)','Comentário'];
 const cell=value=>{const s=String(value??'');return '"'+(/^\s*[=+\-@\t\r]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
 const body=[fields,...rows.map(a=>[person(a.owner),stamp(a.at),a.subject,a.topic,a.mode,a.prompt,a.response,valStatus(a),a.seconds,a.feedback])].map(r=>r.map(cell).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\uFEFF',body],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='atlas-relatorio.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function printReport(){const rows=within('attempts').filter(a=>!filter.result||valStatus(a)===filter.result).sort(sortLast);const g=graded(rows);const win=window.open('','_blank');if(!win)throw Error('Permita a abertura da janela de impressão para gerar o PDF.');win.opener=null;win.document.open();win.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Atlas · Relatório de desempenho</title><style>body{font:14px system-ui;margin:24px;color:#142827}table{width:100%;border-collapse:collapse}th,td{text-align:left;border-bottom:1px solid #ccc;padding:8px}tr{break-inside:avoid}h1{font-size:24px}</style><h1>Relatório de desempenho</h1><p>${esc(filter.student?person(filter.student):'Todos os alunos')} · ${esc(filter.subject||'Todas as disciplinas')} · ${esc(filter.topic||'Todos os assuntos')} · ${dayText(filter.since)} a ${dayText(filter.until)}</p><p>${rows.length} tentativas · ${countRight(g)} acertos · ${g.length-countRight(g)} erros · ${pct(countRight(g),g.length)} de aproveitamento</p>${table(['Aluno / data','Disciplina e assunto','Questão','Resposta','Avaliação'],rows.map(a=>[`${esc(person(a.owner))}<br>${esc(stamp(a.at))}`,`${esc(a.subject)} · ${esc(a.topic)}`,esc(a.prompt),esc(a.response),`${esc(valStatus(a))}<br>${esc(a.feedback)}`]))}</html>`);win.document.close();win.focus();win.print()}


 function showError(err){notice=errorNotice(err);const status=root.querySelector('.td-status');if(status)status.textContent=notice}
 function find(kind,id,owner){return (data[kind]||[]).find(a=>a.id===id&&a.owner===owner)}
 async function action(name,id,owner){
 let changed=false;
 switch(name){
 case 'refresh':await reload();return;case 'csv':csv();return;case 'print':printReport();return;
 case 'clear-filters':Object.assign(filter,{student:'',subject:'',topic:'',since:'',until:'',result:''});page=0;break;
 case 'cancel-edit':edit=null;notice='';break;
 case 'hist-next':page++;break;case 'hist-prev':page=Math.max(0,page-1);break;
 case 'bank-next':questionPage++;break;case 'bank-prev':questionPage=Math.max(0,questionPage-1);break;
 case 'grade':edit={kind:'grade',item:find('attempts',id,owner)};break;
 case 'edit-task':edit={kind:'task',item:find('tasks',id,owner)};break;
 case 'new-question':edit={kind:'question',item:{subject:filter.subject||subjects[0]}};break;
 case 'edit-question':edit={kind:'question',item:content.find(q=>q.id===id)};break;
 case 'rename':edit={kind:'rename',item:roster.find(p=>p.id===id)};break;
 case 'open-student':section='overview';filter.student=id;notice='';await reload();return;
 case 'delete-task':
 if(!confirm('Excluir esta tarefa permanentemente?'))return;
 await remove('tasks',id,owner);notice='Tarefa excluída.';changed=true;break;
 case 'delete-question':
 if(!confirm('Excluir esta questão do banco de estudos?'))return;
 await put('questions',{id,hidden:true});notice='Questão excluída.';questionPage=0;changed=true;break;
 case 'delete-material':
 if(!confirm('Excluir este material da lista do capítulo?'))return;
 await remove('materials',id);notice='Material removido do capítulo.';changed=true;break;
 case 'open-material':{
 const win=window.open('','_blank');if(!win)throw Error('Permita a abertura do arquivo em uma nova aba.');win.opener=null;try{const url=await materialUrl(materials.find(m=>m.id===id).path);win.location.replace(url)}catch(err){win.close();throw err}return}
 case 'reset-progress':
 if(!confirm(`Limpar permanentemente o histórico de respostas, acessos e estudo de ${person(id)}? As tarefas voltarão a ficar pendentes.`))return;
 await clearProgress(id);notice='Progresso do aluno reiniciado.';changed=true;break;
 case 'restart':{
 if(!confirm('Reiniciar esta atividade? O histórico de respostas será preservado.'))return;
 const {owner:ignored,...activity}=find('activities',id,owner);
 await put('activities',{...activity,status:'restarted'},owner);
 const drafts=await list('drafts',owner);for(const d of drafts.filter(d=>d.activityId===id||d.id===id))await remove('drafts',d.id,owner);
 notice='Atividade reiniciada. O histórico continua disponível.';changed=true;break}
 default:return;
 }
 if(changed)await reload();else paint();
 }
 async function submitForm(form){
 const f=new FormData(form),v=k=>String(f.get(k)||'').trim(),lines=k=>v(k).split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 const kind=form.dataset.form;let message='';
 switch(kind){
 case 'search':filter.query=v('query');questionPage=0;paint();return;
 case 'add-student':await addStudent(v('name'),v('email'),String(f.get('password')));message='Aluno cadastrado.';break;
 case 'rename':await saveStudent(edit.item.id,v('name'));message='Nome atualizado.';break;
 case 'grade':{const {owner,...a}=edit.item;await put('attempts',{...a,correct:v('correct')==='yes',feedback:v('feedback'),gradedAt:new Date().toISOString()},owner);message='Avaliação salva no histórico do aluno.';break}
 case 'task':await put('tasks',{title:v('title'),subject:v('subject'),date:v('date'),done:false},v('owner'));message='Tarefa atribuída.';break;
 case 'edit-task':{const {owner,...t}=edit.item;await put('tasks',{...t,title:v('title'),subject:v('subject'),date:v('date'),done:v('status')==='Concluída'},owner);message='Tarefa atualizada.';break}
 case 'calendar':{
 const exams=Object.fromEntries(subjects.map((s,i)=>[s,v('exam'+i)]));if(Object.values(exams).some(day=>day<v('start')))throw Error('Cada prova deve ocorrer a partir do início dos estudos.');
 await put('settings',{...calendar,id:'calendar',start:v('start'),minutes:Number(v('minutes')),breakMinutes:Number(v('breakMinutes')),exams});message='Cronograma atualizado para os alunos.';break}
 case 'question':{
 const stages=f.getAll('stages');if(!stages.length)throw Error('Selecione Teste, Prova ou ambos.');
 const type=v('type'),opts=lines('options'),answer=v('answer');if((['choice','boolean'].includes(type)||(type==='image'&&opts.length>0))&&opts.length<2)throw Error('Cadastre pelo menos duas alternativas.');
 if((['choice','boolean'].includes(type)||(type==='image'&&opts.length>0))&&!opts.includes(answer))throw Error('Informe a resposta esperada exatamente como aparece na alternativa correta.');
 const mistakes={};for(const line of lines('mistakes')){const i=line.indexOf('|');if(i<1||!line.slice(i+1).trim())throw Error('Use alternativa | comentário para cada erro comum.');mistakes[line.slice(0,i).trim()]=line.slice(i+1).trim()}
 const chapter=v('chapter');if(v('subject')==='Inglês'&&(!chapter||stages.length!==1||stages[0]!== (Number(chapter)<=9?'Teste':'Prova')))throw Error('Selecione o capítulo e a avaliação correspondente: 7–9 para Teste, 10–12 para Prova.');
 const image=v('image');if(image&&!/^https?:\/\//i.test(image)&&image!==edit.item.image)throw Error('Informe um endereço de imagem iniciado com https:// ou http://.');
 await put('questions',{...edit.item,id:edit.item.id||crypto.randomUUID(),subject:v('subject'),topic:v('subject')==='Inglês'?'Capítulo '+chapter:v('topic'),chapter,englishSkill:v('englishSkill'),level:v('level'),stages,type,prompt:v('prompt'),options:opts,answer,explanation:v('explanation'),steps:lines('steps'),mistakes,example:v('example'),tip:v('tip'),formula:v('formula'),image});message='Questão salva no banco de estudos.';break}
 case 'material':{const file=f.get('file');if(!v('text')&&!file?.size)throw Error('Escreva o conteúdo ou selecione um arquivo.');const path=file?.size?await upload(file,v('chapter')):'';await put('materials',{chapter:v('chapter'),title:v('title'),text:v('text'),path});filter.chapter=v('chapter');message='Material adicionado ao capítulo.';break}
 default:return;
 }
 edit=null;notice=message;await reload();
 }
 const listener={signal:controller.signal};
 root.addEventListener('click',async event=>{const b=event.target.closest('button[data-action]');if(!b||!root.contains(b)||busy)return;busy=true;try{await action(b.dataset.action,b.dataset.id,b.dataset.owner)}catch(err){showError(err)}finally{busy=false}},listener);
 root.addEventListener('change',event=>{const field=event.target;if(!field.dataset.filter||busy)return;const name=field.dataset.filter;filter[name]=field.value;if(name==='subject'||name==='student')filter.topic='';if(filter.until&&filter.since&&filter.until<filter.since){if(name==='since')filter.until=filter.since;else filter.since=filter.until}page=0;questionPage=0;notice='';paint()},listener);
 root.addEventListener('submit',async event=>{const form=event.target;if(!form.dataset.form)return;event.preventDefault();if(busy)return;busy=true;const b=form.querySelector('[type=submit]');if(b)b.disabled=true;try{await submitForm(form)}catch(err){showError(err)}finally{busy=false;if(b)b.disabled=false}},listener);
 root.innerHTML='<div class="td-shell" role="status">Carregando painel do professor…</div>';try{await reload()}catch(err){if(!controller.signal.aborted)root.textContent=errorNotice(err)}

}
export {renderTeacher};
