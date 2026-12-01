export const subjects=['Português','Matemática','Geografia','Inglês','Redação'];
export const levels=['Fácil','Intermediário','Difícil'];
export const modes=['Aprender','Treinar','Revisar erros','Simulado'];
export const defaults={id:'calendar',start:'2026-11-30',minutes:35,breakMinutes:10,exams:{'Português':'2026-12-14','Redação':'2026-12-14','Geografia':'2026-12-15','Matemática':'2026-12-16','Inglês':'2026-12-17'}};
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const stamp=()=>new Date().toISOString();
export const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const localDate=k=>new Date(k+'T12:00:00');
export const dayGap=(a,b)=>Math.round((localDate(b)-localDate(a))/86400000);
export function shift(date,n){let d=localDate(date);d.setDate(d.getDate()+n);return dateKey(d)}
export function dateLabel(key,options={day:'numeric',month:'long'}){return localDate(key).toLocaleDateString('pt-BR',options)}
export function mergeBank(seed,custom){let map=new Map(seed.map(q=>[q.id,q]));for(const q of custom)map.set(q.id,q);return [...map.values()].filter(q=>!q.hidden)}
const norm=s=>String(s??'').trim().normalize('NFC').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
function ratio(s){
 const m=norm(s).replaceAll(',','.').match(/^([+-]?\d+(?:\.\d+)?)(?:\s*\/\s*([+-]?\d+(?:\.\d+)?))?$/);
 if(!m||Number(m[2])===0)return NaN;return Number(m[1])/Number(m[2]??1);
}
export function grade(q,response){
 if(['open','essay'].includes(q.type))return null;
 if(['number','image'].includes(q.type) && !(q.requireSimplified || q.simplified || /simplifi|irredutível/i.test(q.topic+' '+q.prompt))){
   const a=ratio(q.answer),b=ratio(response);
   if(Number.isFinite(a)&&Number.isFinite(b))return Math.abs(a-b)<1e-9;
 }
 if(['match','order'].includes(q.type))return norm(q.answer).replace(/\s*,\s*/g,',')===norm(response).replace(/\s*,\s*/g,',');
 return norm(q.answer).replace(/\s*\/\s*/g,'/')===norm(response).replace(/\s*\/\s*/g,'/');
}
export function selection(pool,attempts,mode,now=Date.now(),rng=Math.random){
 const history=new Map(),topics=new Map();
 for(const a of [...attempts].sort((a,b)=>a.at.localeCompare(b.at))){
  if(a.correct==null)continue;
  const h=history.get(a.questionId)||{streak:0};h.streak=a.correct?h.streak+1:0;h.correct=a.correct;h.at=Date.parse(a.at);history.set(a.questionId,h);
  const key=a.subject+'|'+a.topic,t=topics.get(key)||[0,0];t[0]+=Number(a.correct);t[1]++;topics.set(key,t);
 }
 return pool.map(q=>{
  const h=history.get(q.id),t=topics.get(q.subject+'|'+q.topic),weak=t&&t[0]/t[1]<0.5;
  const due=h? h.at+86400000*(h.streak===0?0:Math.min(30,2**(h.streak-1))) : 0;
  const score=mode==='Simulado'?0:h?.correct===false?4:h&&due<=now?3:!h?2:0;
  return {q,include:mode!=='Revisar erros'||h?.correct===false||weak,rank:score+rng()};
 }).filter(x=>x.include).sort((a,b)=>b.rank-a.rank).slice(0,mode==='Simulado'?10:5).map(x=>x.q);
}
export function stats(attempts,activities=[],today=dateKey()){
 const graded=attempts.filter(a=>a.correct!=null),right=graded.filter(a=>a.correct).length;
 const days=new Set(attempts.map(a=>dateKey(new Date(a.at))));let streak=0,k=days.has(today)?today:shift(today,-1);
 while(days.has(k)){streak++;k=shift(k,-1)}
 const completed=activities.filter(a=>a.status==='completed').length;
 const xp=attempts.length*3+right*5+attempts.filter(a=>a.mode==='Revisar erros').length*2+completed*15;
 return {right,graded:graded.length,pct:graded.length?Math.round(100*right/graded.length):0,xp,level:Math.floor(xp/100)+1,streak,completed};
}
export function daily(date,intent,custom,activities){
 const index=dayGap(intent.start,date), eligible=subjects.filter(s=>intent.exams[s]>=date);
 const recommended=index<0||!eligible.length?[]:eligible.filter(s=>intent.exams[s]===date);
 if(index>=0&&!recommended.length&&eligible.length){recommended.push(eligible[index%eligible.length]);if(eligible.length>1)recommended.push(eligible[(index+1)%eligible.length]);}
 return [...recommended.map(subject=>({id:'plan-'+date+'-'+subject,title:'Sessão de '+subject,subject,date,done:activities.some(a=>a.status==='completed'&&a.subject===subject&&dateKey(new Date(a.at))===date),planned:true})),...custom.filter(t=>t.date===date)];
}