// Mantém os mesmos IDs para o histórico acompanhar o conceito em ambos os formatos.
export function flashcard(q){
 if(q.options?.length>=2)return q;
 if(!['number','image'].includes(q.type))return null;
 const value=String(q.answer),parts=value.split('/').map(Number);
 if(!parts.every(Number.isFinite))return null;
 const options=[value],mistakes={...q.mistakes};
 for(const offset of [1,-1,2]){
  if(parts[0]+offset<0)continue;
  const alternative=parts.length===2?(parts[0]+offset)+'/'+parts[1]:String(parts[0]+offset);
  if(options.includes(alternative))continue;
  options.push(alternative);
  mistakes[alternative]='Você escolheu '+alternative+'. Confira a etapa que leva ao resultado: '+q.steps.at(-1);
  if(options.length===3)break;
 }
 const pos=[...q.id].reduce((n,c)=>n+c.charCodeAt(0),0)%options.length;
 return {...q,options:[...options.slice(pos),...options.slice(0,pos)],mistakes};
}
