import test from 'node:test';import assert from 'node:assert/strict';
import {questions,lessons} from '../public/bank.js';
import {grade,selection,stats,defaults,daily} from '../public/core.js';
test('banco curricular e campos didáticos',()=>{
 assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
 for(const l of lessons.filter(l=>!l.pending))assert(questions.filter(q=>q.subject===l.subject&&q.topic===l.topic).length>=20,l.topic);
 for(const q of questions){assert(q.prompt&&q.answer&&q.explanation&&q.steps.length&&q.tip&&q.example,q.id);if(q.options?.length&&['choice','boolean'].includes(q.type))assert(q.options.includes(q.answer),q.id)}
 assert.equal(questions.filter(q=>q.subject==='Inglês').length,0);assert.equal(new Set(questions.map(q=>q.type)).size,10);
});
test('frações equivalentes, forma irredutível e correção manual',()=>{
 const q={type:'number',topic:'Frações',prompt:'Calcule',answer:'1/2'};
 for(const v of ['2/4','0,5','0.50'])assert.equal(grade(q,v),true);
 for(const v of ['1/0','', '2/3'])assert.equal(grade(q,v),false);
 assert.equal(grade({...q,requireSimplified:true},'2/4'),false);assert.equal(grade({...q,type:'essay'},'texto'),null);
});
test('revisão, XP e datas das avaliações',()=>{
 const base={subject:'Matemática',topic:'Adição'},pool=['a','b'].map(id=>({...base,id})),record={...base,at:'2026-11-30T15:00:00Z',correct:false,questionId:'a'};
 assert.equal(selection(pool,[record],'Revisar erros',Date.now(),()=>0)[0].id,'a');assert(stats([record]).xp>0);
 assert.deepEqual(daily('2026-12-14',defaults,[],[]).map(t=>t.subject).sort(),['Português','Redação']);
});
