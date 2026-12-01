// Conteúdo curricular original. Os IDs permanecem estáveis entre sessões.
export const questions = [];
export const lessons = [];
const both = ['Teste', 'Prova'];
const test = ['Teste'];
const exam = ['Prova'];
const levels = ['Fácil', 'Intermediário', 'Difícil'];
function unit(subject, topic, stages, summary, example, tip) {
  const lesson = { subject, topic, stages, summary, example, tip };
  lessons.push(lesson);
  let count = 0;
  const prefix = (subject + '-' + topic).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return function add(q) {
    const i = count++;
    const item = { ...lesson, id: prefix + '-' + String(i + 1).padStart(2, '0'), level: levels[i % 3], ...q };
    item.answer = String(item.answer);
    if (item.options) {
      const choices = [...new Set(item.options.map(String))];
      const offset = (i + prefix.length) % choices.length;
      item.options = [...choices.slice(offset), ...choices.slice(0, offset)];
    }
    questions.push(item);
  };
}
const pt = 'Português', math = 'Matemática', geo = 'Geografia', writing = 'Redação';
// Cada situação sustenta quatro tarefas: recuperar uma informação, relacionar elementos,
// justificar uma leitura e transferir o conceito para uma nova produção.
function cases(subject, title, stage, summary, example, tip, rows) {
  const add = unit(subject, title, stage, summary, example, tip);
  for (const [scene, question, correct, wrong, whyWrong, inference, response, evidence, project] of rows) {
    add({type:'choice',level:'Fácil',prompt:scene+'\n\n'+question,options:[correct,wrong],answer:correct,
      explanation:evidence,steps:['Releia a situação e localize uma pista ligada à pergunta.',evidence],
      mistakes:{[wrong]:whyWrong}});
    add({type:'boolean',level:'Intermediário',prompt:scene+'\n\nJulgue a afirmação. '+(rows.indexOf(rows.find(r=>r[0]===scene))%2 ? wrong : correct)+'.',
      options:['Verdadeiro','Falso'],answer:rows.findIndex(r=>r[0]===scene)%2?'Falso':'Verdadeiro',
      explanation:evidence, steps:[evidence,'Compare essa pista com o sentido da afirmação.'],mistakes:{Verdadeiro:whyWrong,Falso:evidence}});
    add({type:'open',level:'Intermediário',prompt:scene+'\n\n'+inference,answer:response,explanation:response,
      steps:['Identifique o elemento indicado na pergunta.',evidence,'Explique a relação com suas próprias palavras.']});
    add({type:subject===writing?'essay':'open',level:'Difícil',prompt:scene+'\n\n'+project,
      answer:'A resposta deve atender à proposta, usar pelo menos um detalhe da situação e desenvolver uma ideia coerente.',
      explanation:'Uma resposta bem construída parte de uma pista concreta. '+evidence,
      steps:['Selecione uma pista do enunciado.','Desenvolva a sua resposta e confira se ela atende à proposta.']});
  }
}
const stories = [
['Ao ouvir o primeiro trovão, Lia recolheu do varal os uniformes ainda úmidos. Minutos depois, as gotas marcaram o chão.','O que motivou a pressa de Lia?','O trovão anunciou a possibilidade de chuva','Os uniformes já estavam secos','O texto informa que os uniformes ainda estavam úmidos.','Que detalhe confirma a previsão de Lia?','As gotas no chão confirmam que começou a chover.','O trovão vem antes da decisão de recolher as roupas.','Reconte a cena do ponto de vista de Lia, preservando a sequência das ações.'],
['Davi escreveu “volto já” e apoiou o bilhete na mesa. Quando voltou, encontrou um desenho do gato sobre o papel. A irmã escondia o lápis atrás das costas.','Que pista relaciona a irmã ao desenho?','Ela escondia o lápis','Davi desenhou antes de sair','O texto só informa que Davi escreveu o bilhete.','Por que o leitor suspeita da irmã sem ter certeza?','O lápis é um indício, mas o narrador não diz que viu a irmã desenhando.','A irmã esconde o objeto que poderia ter sido usado no desenho.','Acrescente uma fala da irmã que esclareça o mistério e combine com a cena.'],
['A placa da horta dizia “colha só o que vai usar”. Bia separou duas folhas e deixou as outras para a próxima família.','Qual é a finalidade da placa?','Orientar a colheita compartilhada','Proibir toda colheita','A placa permite colher a quantidade necessária.','Como a atitude de Bia se relaciona com a placa?','Bia segue a orientação e preserva parte da colheita para outras pessoas.','A expressão “só o que vai usar” limita a quantidade.','Escreva outro aviso curto para os visitantes da horta e explique sua finalidade.'],
['No treino, Ivo deixou a bola passar três vezes. Na quarta, respirou fundo e defendeu. O time inteiro bateu palmas.','Quando o time aplaudiu?','Depois da defesa','Antes da primeira tentativa','As palmas aparecem depois da quarta tentativa.','Que mudança ocorre entre o início e o fim?','Ivo passa de três tentativas sem defesa a uma defesa celebrada pelo time.','Os marcadores “três vezes” e “na quarta” organizam os acontecimentos.','Escreva uma mensagem de incentivo a Ivo usando uma informação do texto.'],
['Às oito, a biblioteca estava vazia. Às nove, não sobrava cadeira. Na porta, um cartaz anunciava uma conversa com a autora do livro da turma.','Que acontecimento pode explicar a chegada do público?','A conversa com a autora','A retirada das cadeiras','O texto registra que os lugares foram ocupados, sem mencionar retirada.','Qual informação é explícita e qual ligação precisa ser inferida?','O cartaz anuncia a conversa. A relação entre esse evento e o público é inferida.','O cartaz e a mudança na ocupação aparecem juntos na narrativa.','Escreva uma chamada para o evento usando duas informações do texto.']
];
cases(pt,'Leitura e interpretação textual',both,'A leitura combina informações explícitas com inferências apoiadas em pistas. Observe quem age, em que ordem e com qual finalidade.','Se a personagem abre um guarda-chuva ao ver nuvens escuras, podemos inferir que espera chuva.','Para cada conclusão, encontre uma palavra ou ação que a sustente.',stories);
cases(writing,'Interpretação textual',exam,'Ao interpretar um texto, distinga a voz do narrador, o que os personagens fazem e as conclusões que o leitor constrói.','Um bilhete com um pedido tem finalidade diferente de um relato sobre esse pedido.','Destaque fatos antes de explicar sua leitura.',stories);
const verbs = [
['cant','a'],['vend','e'],['part','i'],['estud','a'],['beb','e'],['abr','i'],['pint','a'],['corr','e'],['assist','i'],['brinc','a'],['aprend','e'],['divid','i'],['salt','a'],['escrev','e'],['decid','i'],['nad','a'],['tem','e'],['permit','i'],['fal','a'],['receb','e']
];
for(const [title,summary,example,tip] of [
['Radical','O radical carrega o sentido lexical básico de uma palavra. Em muitos verbos regulares, ele se mantém nas formas flexionadas.','Em pulamos e pulava, aparece o radical pul-.','Compare as formas da mesma família.'],
['Vogal temática','A vogal temática liga o radical às terminações e, no infinitivo regular, indica a conjugação.','Em bater, bat- é radical, -e- é vogal temática e -r marca o infinitivo.','Observe a vogal imediatamente anterior ao -r no infinitivo regular.'],
['Tema','O tema verbal resulta da união do radical à vogal temática.','Em pular, pul- + -a- forma pula-, o tema.','Una o radical à vogal da conjugação.']]){
  const add=unit(pt,title,both,summary,example,tip);
  verbs.forEach(([root,v],i)=>{
    const stem=root+v, word=stem+'r';
    const correct= title==='Radical'?root:title==='Tema'?stem:v;
    const forms=[root,v,stem,'r'];
    const roles={[root]:'o radical',[v]:'a vogal temática',[stem]:'o tema',r:'a marca do infinitivo'};
    const explanation='Em '+word+', '+root+' é o radical, '+v+' é a vogal temática e '+stem+' é o tema.';
    const prompts=['Qual é '+roles[correct]+' do verbo “'+word+'”?','Complete a análise do verbo “'+word+'”. '+roles[correct].replace(/^./,c=>c.toUpperCase())+' é ___.','Um colega separou “'+word+'” em '+root+' + '+v+' + r. Qual segmento ou combinação representa '+roles[correct]+'?'];
    add({type:i%3===1?'gap':'choice',prompt:prompts[i%3],answer:correct,options:i%3===1?undefined:forms,
      explanation,steps:['Localize a terminação do infinitivo em '+word+'.',explanation],mistakes:Object.fromEntries(forms.filter(a=>a!==correct).map(a=>[a,'O segmento “'+a+'” representa '+roles[a]+' em '+word+'.']))});
  });
}
const nominals=['gato','pato','aluno','menino','amigo','primo','tio','neto','sobrinho','afilhado'];
for (const title of ['Morfemas gramaticais','Desinências']) {
 const add=unit(pt,title,both,'Os morfemas gramaticais expressam informações como número, pessoa, tempo e modo. As desinências indicam flexões.','Em meninas, -s indica plural. Em cantávamos, -va- indica o pretérito imperfeito do indicativo.','Compare duas formas e observe o que mudou na informação gramatical.');
 nominals.forEach((word,i)=>{
 const plural=word.slice(0,-1)+'as';
 const askGender=i%2===0;
 const answer=askGender?'Gênero feminino':'Número plural',mark=askGender?'a':'s', other=askGender?'Número plural':'Gênero feminino';
 const explanation='Em '+plural+', -a indica gênero feminino, enquanto -s indica plural.';
 add({type:'choice',level:'Fácil',prompt:'Compare “'+word+'” e “'+plural+'”. Que informação o segmento -'+mark+' expressa em “'+plural+'”?',options:[answer,other,'Tempo passado'],answer,explanation,steps:['Compare a forma masculina singular com a feminina plural.',explanation],mistakes:{[other]:'Essa informação aparece no outro segmento final da palavra.','Tempo passado':'O substantivo desta comparação não tem flexão de tempo.'}});
 const root=['cant','estud','pint','brinc','salt','nad','fal','pul','and','cuid'][i];
 const tense=i%2===0, form=root+'ávamos';
 const exp='Em '+form+', -va- marca o pretérito imperfeito do indicativo e -mos indica a primeira pessoa do plural.';
 add({type:'gap',level:tense?'Difícil':'Intermediário',prompt:'Na frase “Nós '+form+' todos os dias”, escreva, sem hífens, a desinência que indica '+(tense?'tempo e modo':'pessoa e número')+'.',answer:tense?'va':'mos',explanation:exp,steps:['Reconheça a ideia de ação habitual no passado e a pessoa que fala.',exp]});
 });
}

const prefixes=[
['reler','re','ler','repetição'],['reabrir','re','abrir','repetição'],['infeliz','in','feliz','negação'],['incerto','in','certo','negação'],['desleal','des','leal','negação'],['desmontar','des','montar','reversão'],['pré-história','pré','história','anterioridade'],['antebraço','ante','braço','posição anterior'],['subsolo','sub','solo','posição inferior'],['superlotado','super','lotado','intensidade'],['refazer','re','fazer','repetição'],['desligar','des','ligar','reversão'],['impossível','im','possível','negação'],['inativo','in','ativo','negação'],['desatar','des','atar','reversão'],['submarino','sub','marino','posição inferior'],['pré-escola','pré','escola','anterioridade'],['recontar','re','contar','repetição'],['desumano','des','humano','negação'],['reorganizar','re','organizar','repetição']
];
const suffixes=[
['florista','ista','flor','ocupação'],['jornalista','ista','jornal','ocupação'],['dentista','ista','dente','ocupação'],['pianista','ista','piano','ocupação'],['livreiro','eiro','livro','ocupação'],['sapateiro','eiro','sapato','ocupação'],['pedreiro','eiro','pedra','ocupação'],['jardineiro','eiro','jardim','ocupação'],['felizmente','mente','feliz','modo'],['lentamente','mente','lenta','modo'],['claramente','mente','clara','modo'],['rapidamente','mente','rápida','modo'],['bondade','dade','bom','qualidade'],['beleza','eza','belo','qualidade'],['tristeza','eza','triste','estado ou qualidade'],['pureza','eza','puro','qualidade'],['casinha','inha','casa','diminuição ou afeto'],['mesinha','inha','mesa','diminuição ou afeto'],['livrinho','inho','livro','diminuição ou afeto'],['barquinho','inho','barco','diminuição ou afeto']
];
for(const [topic,rows,stage] of [['Prefixos e sufixos',[...prefixes.slice(0,10),...suffixes.slice(0,10)],both],['Prefixação',prefixes,exam],['Sufixação',suffixes,exam]]){
 const add=unit(pt,topic,stage,'Um afixo acrescenta sentido à base de uma palavra. O prefixo vem antes da base e o sufixo vem depois.','Em reler, re- indica repetição. Em florista, -ista indica quem exerce determinada atividade.','Localize a base e observe em qual lado aparece o elemento acrescentado.');
 rows.forEach((row,i)=>{
 const [word,affix,base,meaning]=row, prefix=prefixes.includes(row), affixType=prefix?'prefixo':'sufixo';
 const explanation='Na formação de “'+word+'”, o '+affixType+' '+affix+' se associa à base “'+base+'” e expressa '+meaning+'.';
 const prompts=['Escreva, sem hífen, o '+affixType+' de “'+word+'”.','Que sentido o '+affixType+' traz a “'+word+'”?','Identifique a base de “'+word+'” entre as opções.'];
 const others=word==='reler'?['tempo passado','aumento']:['número plural','tempo futuro'];
 const choices=i%3===1?[meaning,...others]:[base,affix,word];
 add({type:i%3===0?'gap':'choice',prompt:prompts[i%3],options:i%3===0?undefined:choices,answer:[affix,meaning,base][i%3],explanation,steps:['Compare “'+word+'” com “'+base+'”.',explanation],mistakes:Object.fromEntries(choices.slice(1).map(a=>[a,i%3===1?'O afixo modifica o significado lexical e, neste exemplo, expressa '+meaning+'.':a===word?'Essa é a palavra já formada.':'Esse segmento é o afixo acrescentado.']))});
 });
}
const joins=[
['guarda-chuva','guarda','chuva'],['beija-flor','beija','flor'],['passatempo','passa','tempo'],['girassol','gira','sol'],['couve-flor','couve','flor'],['segunda-feira','segunda','feira'],['pé-de-moleque','pé','moleque'],['guarda-roupa','guarda','roupa'],['paraquedas','para','quedas'],['quebra-cabeça','quebra','cabeça']
];
const fusions=[['planalto','plano','alto'],['aguardente','água','ardente'],['pernalta','perna','alta'],['embora','em boa','hora'],['fidalgo','filho','de algo']];
for(const [title,definition,sample] of [
['Justaposição','Na justaposição, as bases de uma palavra composta conservam suas formas sonoras. A grafia pode exigir ajustes.','Em girassol, o segundo s conserva o som inicial de sol.'],
['Aglutinação','Na aglutinação, elementos se fundem com perda ou transformação de sons. Algumas palavras conservam uma história que já não se percebe à primeira leitura.','Planalto resulta da fusão de plano e alto, com desaparecimento do o de plano.'],
['Processos de formação de palavras','Na derivação, uma base recebe um afixo. Na composição, duas ou mais bases formam uma unidade de sentido.','Desleal resulta de prefixação. Guarda-chuva resulta de composição por justaposição.']]){
 const add=unit(pt,title,exam,definition,sample,'Compare a palavra formada com os elementos que lhe deram origem.');
 for(let i=0;i<20;i++){
 const kinds=['Prefixação','Sufixação','Justaposição','Aglutinação'];
 const index=title==='Justaposição'?2:title==='Aglutinação'?3:i%4;
 const rows=[prefixes,suffixes,joins,fusions][index], k=title==='Processos de formação de palavras'?Math.floor(i/4):i%rows.length;
 const [word,left,right]=rows[k], result=kinds[index];
 const p=title==='Processos de formação de palavras'?i%2:Math.floor(i/rows.length);
 const pair=left+' + '+right;
 const detail=index===2?'Os elementos conservam suas formas sonoras.':index===3?'A fusão transforma a forma sonora dos elementos originais.':'Um '+(index===0?'prefixo aparece antes':'sufixo aparece depois')+' da base.';
 const pieces=index<2?('base “'+right+'” e afixo “'+left+'”'):('elementos “'+left+'” e “'+right+'”');
 const explanation='“'+word+'” reúne '+pieces+'. '+detail;
 const prompts=['Como se classifica a formação de “'+word+'”?','Quais elementos participam da formação de “'+word+'”?','Compare “'+word+'” com '+pair+'. Que evidência sonora sustenta sua classificação?','Explique a um colega a formação de “'+word+'” e compare com guarda-sol.'];
 const choices=p===0?kinds:[pair,'re + '+word,word+' + mente'];
 add({type:p>1?'open':'choice',prompt:prompts[p],options:p>1?undefined:choices,answer:p===0?result:p===1?pair:explanation,explanation,steps:['Reconheça os '+pieces+'.',detail,'Classifique o processo como '+result.toLowerCase()+'.'],mistakes:Object.fromEntries(choices.filter(c=>c!==(p===0?result:pair)).map(c=>[c,(p===0?({Prefixação:'A prefixação acrescenta um prefixo à base.',Sufixação:'A sufixação acrescenta um sufixo à base.',Justaposição:'Na justaposição as bases mantêm seus sons.',Aglutinação:'Na aglutinação as bases sofrem alteração sonora.'}[c]):'Essa divisão acrescenta elementos que não pertencem à formação da palavra.')+' '+detail]))});
 }
}
const gcd=(a,b)=> b?gcd(b,a%b):a;
const frac=(a,b)=>{const g=gcd(a,b);return (a/g)+'/'+(b/g)};
const arithmetic=[
 ['Adição','Somar reúne quantidades ou acrescenta uma parcela à quantidade inicial.','38 + 24 = 62. Some 30 + 20 e depois 8 + 4.','alunos recolheram','tampinhas'],
 ['Subtração','Subtrair permite descobrir o que restou ou a diferença entre duas quantidades.','75 − 28 = 47. Retire 20 e depois 8.','a biblioteca emprestou','livros'],
 ['Multiplicação','A multiplicação reúne grupos com a mesma quantidade.','6 caixas com 8 lápis contêm 6 × 8 = 48 lápis.','a turma organizou','cartões'],
 ['Divisão','Dividir reparte igualmente uma quantidade ou mede quantos grupos cabem nela.','48 lápis em 6 caixas iguais dão 48 ÷ 6 = 8 lápis por caixa.','o clube distribuiu','fichas']
];
function operation(op,i) {
 const a=op<2?54+i*13:4+i, b=op<2?17+i*3:3+i%7;
 const sign=['+','−','×','÷'][op];
 const n=op===3?a*b:a;
 const result=[a+b,a-b,a*b,a][op];
 const story=[
 'A turma recolheu '+a+' tampinhas pela manhã e '+b+' à tarde. Quantas recolheu ao todo?',
 'Havia '+a+' livros disponíveis. A biblioteca emprestou '+b+'. Quantos ficaram disponíveis?',
 'Uma exposição reúne '+a+' painéis com '+b+' cartões em cada painel. Quantos cartões há?',
 'O clube quer repartir '+n+' fichas em '+b+' equipes, com quantidades iguais. Quantas fichas cada equipe recebe?'][op];
 const expression=n+' '+sign+' '+b;
 const method=[(a+' + '+(b-b%10)+' + '+b%10),(a+' − '+(b-b%10)+' − '+b%10),(a+' × '+(b-1)+' + '+a),(b+' × '+a+' = '+n)][op];
 return {type:'number',prompt:i%2?story:'Calcule '+expression+'.',answer:result,explanation:expression+' = '+result+'.',formula:expression,steps:[['Separe a segunda parcela em dezenas e unidades.','Separe a quantidade retirada em dezenas e unidades.','Calcule um grupo a menos e some o último grupo.','Procure o número que multiplicado pelo divisor reproduz o total.'][op],method+' = '+(op===3?n:result)+'.'].map((s,k)=>op===3&&k===1?method+'.':s)};
}
arithmetic.forEach(([name,summary,example],op)=>{
 const add=unit(math,name,test,summary,example,'Confira com uma estimativa ou com a operação inversa.');
 for(let i=0;i<20;i++)add(operation(op,i));
});
{
 const add=unit(math,'Operações com números naturais',exam,'Interprete as quantidades para escolher entre reunir, retirar, formar grupos ou repartir.','Se 6 grupos recebem 9 folhas cada um, o total é 6 × 9 = 54 folhas.','Decida primeiro que quantidade a pergunta pede.');
 for(let i=0;i<20;i++)add(operation(i%4,i+21));
}
const topics=[
 ['Potenciação',test,'Uma potência representa um produto de fatores iguais. A base é o fator repetido e o expoente indica o número de fatores.','3³ = 3 × 3 × 3 = 27.','Conte os fatores, e não os sinais de multiplicação.'],
 ['Radiciação',test,'A raiz quadrada de um quadrado perfeito é o número natural que, multiplicado por si mesmo, resulta no radicando.','√81 = 9, pois 9 × 9 = 81.','Pense na medida do lado de um quadrado.'],
 ['Frações equivalentes',test,'Multiplicar numerador e denominador pelo mesmo número não nulo conserva a fração.','2/3 = 4/6 porque 2 × 2 = 4 e 3 × 2 = 6.','Aplique a mesma mudança às duas partes.'],
 ['Simplificação de frações',test,'Divida numerador e denominador por um divisor comum até que o único divisor comum seja 1.','18/24 = 3/4 após dividir ambos por 6.','Confira se numerador e denominador ainda admitem um divisor comum maior que 1.'],
 ['Operações entre frações',both,'Para somar ou subtrair, obtenha denominadores iguais. Para multiplicar, multiplique numeradores e denominadores. Para dividir, multiplique pela fração inversa do divisor.','1/2 + 1/3 = 3/6 + 2/6 = 5/6.','Leia o sinal antes de escolher o procedimento.'],
 ['Porcentagem',exam,'Por cento significa por cem. Calcule uma parte multiplicando o total pela taxa dividida por 100.','25% de 80 = 25/100 × 80 = 20.','10% corresponde a um décimo do total.'],
 ['Expressões numéricas',exam,'Resolva parênteses antes das operações externas, depois potências e raízes, multiplicações e divisões e, por fim, adições e subtrações. Em cada par de operações de mesma prioridade, siga da esquerda para a direita.','4 + 3 × (8 − 2) = 4 + 18 = 22.','Marque a primeira operação antes de calcular.']
];
function fractionDrawing(n,d){
 const blocks=Array.from({length:d},(_,i)=>'<rect x="'+(8+i*28)+'" y="12" width="26" height="38" fill="'+(i<n?'#16749c':'#fff')+'" stroke="#18324e"/>').join('');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(d*28+16)+' 62">'+blocks+'</svg>');
}
for(const [name,stage,summary,sample,tip] of topics){
 const add=unit(math,name,stage,summary,sample,tip);
 for(let i=0;i<20;i++){
 let prompt,answer,formula,steps,image;
 if(name==='Potenciação'){
 const base=2+i%10,power=2+Math.floor(i/10),expr=base+(power===2?'²':'³');
 prompt=i%2?'Um jogo começa com uma ficha. Em cada uma das '+power+' rodadas, a quantidade é multiplicada por '+base+'. Quantas fichas há no fim?':'Calcule '+expr+'.';
 answer=base**power;formula=expr;steps=['Identifique a base '+base+' e o expoente '+power+'.',Array(power).fill(base).join(' × ')+' = '+answer+'.'];
 }else if(name==='Radiciação'){
 const side=i+3,area=side*side;prompt=i%2?'Um quadrado tem área de '+area+' cm². Quanto mede o lado, em centímetros?':'Calcule √'+area+'.';answer=side;formula='√'+area;steps=['Procure dois fatores naturais iguais com produto '+area+'.',side+' × '+side+' = '+area+'.'];
 }else if(name==='Frações equivalentes'){
 const n=1+i%5,d=n+2+Math.floor(i/5),factor=i%4+2;
 prompt=i%3===0?'Observe a barra. As partes azuis representam uma fração. Se a barra tivesse '+(d*factor)+' partes iguais, quantas seriam azuis?':'Complete a equivalência. '+n+'/'+d+' = □/'+(d*factor)+'. Qual número entra no quadrado?';
 if(i%3===0)image=fractionDrawing(n,d);answer=n*factor;formula=n+'/'+d+' = '+answer+'/'+(d*factor);steps=['A fração de partida é '+n+'/'+d+'. O denominador foi multiplicado por '+factor+'.','Multiplique também o numerador: '+n+' × '+factor+' = '+answer+'.'];
 }else if(name==='Simplificação de frações'){
 const n=i+2,d=n+1,f=2+i%6;prompt='Escreva '+(n*f)+'/'+(d*f)+' na forma irredutível.';answer=frac(n,d);formula=(n*f)+'/'+(d*f)+' = '+answer;steps=['O maior divisor comum é '+f+'.','Divida as duas partes por '+f+' e obtenha '+answer+'.'];
 }else if(name==='Operações entre frações'){
 const n=1+Math.floor(i/4),d=n+2,e=d*2,op=i%4,sign=['+','−','×','÷'][op];
 formula=n+'/'+d+' '+sign+' 1/'+e;prompt='Calcule '+formula+'. Responda com uma fração ou um número equivalente.';
 answer=[frac(n*2+1,e),frac(n*2-1,e),frac(n,d*e),frac(n*e,d)][op];
 steps=[['Use '+e+' como denominador comum.','Transforme a primeira fração em '+(2*n)+'/'+e+' e subtraia os numeradores.','Multiplique os numeradores e os denominadores entre si.','Inverta a segunda fração e transforme a divisão em multiplicação.'][op],['Some '+(n*2)+'/'+e+' e 1/'+e+'.','Mantenha o denominador '+e+'.','Obtenha '+n+'/'+(d*e)+'.','Calcule '+n+'/'+d+' × '+e+'/1.'][op],'O resultado equivale a '+answer+'.'];
 }else if(name==='Porcentagem'){
 const percent=[5,10,20,25,50][i%5],total=80+20*Math.floor(i/5)+20*(i%5);
 prompt=i%2?'Uma escola recebeu '+total+' livros. Se '+percent+'% são de poesia, quantos livros de poesia recebeu?':'Calcule '+percent+'% de '+total+'.';answer=percent*total/100;formula=percent+'/100 × '+total;steps=['Transforme '+percent+'% em '+percent+'/100.',formula+' = '+answer+'.'];
 }else{
 const a=4+i,b=2+i%5,c=8+i%4,first=i%2;formula=first?'('+a+' + '+b+') × '+c:a+' + '+b+' × '+c;prompt='Calcule '+formula+'.';answer=first?(a+b)*c:a+b*c;steps=[first?'Resolva primeiro os parênteses: '+a+' + '+b+' = '+(a+b)+'.':'Resolva primeiro o produto: '+b+' × '+c+' = '+(b*c)+'.',formula+' = '+answer+'.'];
 }
 add({type:image?'image':'number',prompt,answer,formula,steps,image,explanation:steps.join(' '),...(name==='Simplificação de frações'?{requireSimplified:true}:{})});
 }
}
const geography=[
['Espaço rural',test,'O espaço rural reúne atividades econômicas, moradias, cultura e áreas de conservação. Campo e cidade trocam alimentos, serviços, tecnologia e trabalho.','Uma cooperativa rural pode fornecer legumes à merenda de uma escola urbana.','Procure quem produz, quem transporta e quem consome.',[
['A cooperativa de um distrito recolhe o leite de pequenas propriedades. Um caminhão o leva até a fábrica de queijo da cidade.','Qual relação aparece no trajeto do leite?','O campo fornece matéria-prima para a indústria urbana','O queijo sai pronto das fazendas para essa fábrica','A fábrica recebe leite e produz queijo.','Por que uma estrada interrompida afeta os dois espaços?','Os produtores perdem o transporte e a fábrica perde o fornecimento.','O caminhão conecta as propriedades à fábrica.','Trace em palavras o percurso do produto até um consumidor.'],
['Na chácara de Dora, a família cultiva couve, cria galinhas e recebe visitantes interessados em trilhas.','O que a chácara exemplifica?','O espaço rural pode reunir produção e turismo','Todo o trabalho da chácara é industrial','As atividades descritas incluem cultivo, criação e visitas.','Que fonte de renda pode complementar a venda da couve?','A visitação pode gerar renda por guias, refeições ou ingressos.','Os visitantes procuram as trilhas da propriedade.','Sugira uma regra de visitação que proteja as trilhas e explique seu efeito.'],
['Perto de um riacho, agricultores mantêm uma faixa de mata. As raízes ajudam a segurar o solo da margem.','Que função a faixa de mata exerce?','Ajuda a proteger a margem','Transforma o riacho em estrada','O texto trata de solo e raízes junto à água.','O que pode acontecer se toda a faixa for retirada?','A margem fica mais exposta à erosão, e sedimentos podem chegar à água.','As raízes contribuem para a estabilidade da margem.','Descreva duas formas de usar a propriedade preservando o riacho.'],
['Uma família cultiva feijão para a própria mesa e vende o excedente na feira semanal.','Como a família destina sua produção?','Uma parte é consumida e outra é vendida','Toda a produção segue para exportação','O texto informa consumo doméstico e venda na feira.','O que significa excedente nesse caso?','É a parte da colheita que sobra após reservar o consumo familiar.','A venda acontece depois de separar o consumo da família.','Compare essa propriedade com outra que venda toda a produção.'],
['Uma escola rural recebe livros da cidade. No mesmo dia, famílias levam frutas do distrito ao mercado urbano.','Qual ideia os dois trajetos mostram?','Há fluxos nos dois sentidos','Só a cidade recebe produtos','Os livros seguem da cidade para a escola rural.','Quais bens seguem em sentidos diferentes?','Os livros seguem para o campo e as frutas para a cidade.','As setas dos dois percursos apontam em sentidos contrários.','Monte um esquema com duas setas e identifique a função de cada trajeto.']
]],
['Ação humana no clima',test,'A emissão de gases de efeito estufa altera o balanço de energia do planeta. Mudanças no uso do solo também afetam temperatura e umidade locais.','Asfalto exposto ao sol e pouca sombra podem favorecer temperaturas mais altas em uma rua.','Diferencie o tempo de um dia dos padrões observados durante muitos anos.',[
['Duas ruas foram medidas à mesma hora. A rua sombreada marcou 28 °C, e a avenida asfaltada sem árvores, 33 °C.','Que comparação as medições permitem?','A avenida estava mais quente naquele momento','As duas ruas tinham a mesma temperatura','Os termômetros diferem em 5 °C.','Por que repetir a medição em vários dias?','Para verificar se a diferença se repete e reduzir o efeito de condições ocasionais.','As medidas são de um único horário.','Planeje uma comparação de temperatura com uma condição mantida igual.'],
['Um pátio antes coberto por árvores foi asfaltado. Ao meio-dia, os estudantes relatam mais calor ao atravessá-lo.','Que mudança pode contribuir para o desconforto?','A perda de sombra','O aumento da sombra','A descrição informa retirada de árvores.','Que observação ajudaria a investigar a queixa?','Comparar temperaturas de áreas sombreadas e asfaltadas em horários iguais.','O novo piso fica exposto à radiação solar.','Proponha uma melhoria para o pátio e relacione-a à sensação térmica.'],
['Uma frota passou a transportar o mesmo número de passageiros com menos viagens de ônibus a diesel. As distâncias e os veículos por viagem se mantiveram iguais.','Que resultado é esperado?','Menor consumo total de diesel','Maior número total de viagens','O enunciado informa menos viagens.','Como a queima de diesel se relaciona ao clima?','Libera dióxido de carbono, gás que intensifica o efeito estufa quando sua concentração aumenta.','Com menos viagens equivalentes, a quantidade de combustível queimado tende a diminuir.','Descreva uma medida para manter a qualidade do transporte com menos emissão.'],
['Após uma onda de frio, Caio concluiu que o clima global esfriou. Sua colega pediu registros de muitas regiões ao longo de décadas.','Que dados ajudam a avaliar o clima global?','Registros longos de muitas regiões','A temperatura de um bairro em uma manhã','Uma manhã isolada registra tempo local.','Por que uma onda de frio não resolve a questão?','Um episódio local e curto não representa a tendência global de longo prazo.','A conclusão fala do planeta e exige uma escala ampla de observação.','Escreva uma pergunta sobre o tempo e outra sobre o clima.'],
['Antes de uma obra, um terreno tinha copa de árvores e solo úmido. Depois, ficou com telhados e cimento.','Que processo pode diminuir com a retirada das árvores?','A liberação de vapor de água pelas folhas','A quantidade de telhados da obra','A obra acrescenta telhados.','Como as árvores podem contribuir para o conforto térmico?','Fornecem sombra e liberam água por transpiração.','A cobertura vegetal participa das trocas de energia e umidade.','Desenhe com palavras uma sequência que ligue vegetação e microclima.']
]],
['Ação humana na vegetação',test,'Retirada de cobertura vegetal, fragmentação e recuperação mudam habitats e a circulação dos seres vivos. Os efeitos dependem do local e do manejo.','Um corredor com plantas nativas pode conectar dois fragmentos de mata.','Compare a cobertura antes e depois da intervenção.',[
['Uma estrada dividiu a mata em duas partes. Macacos que antes cruzavam a área agora encontram uma pista.','Qual mudança ocorreu?','A mata foi fragmentada','A mata virou um único bloco contínuo','A estrada separou os trechos.','Como a divisão pode afetar os animais?','Pode dificultar o deslocamento e o acesso a alimento.','A pista interrompe a continuidade das copas.','Proponha uma forma de restabelecer a passagem e descreva o resultado esperado.'],
['Na recuperação de um terreno, estudantes plantaram espécies nativas de diferentes alturas.','O que caracteriza a intervenção?','A recomposição da vegetação','A pavimentação de uma floresta','Foram plantadas espécies nativas.','Por que acompanhar as mudas depois do plantio?','Para verificar sobrevivência, crescimento e necessidades de cuidado.','O plantio é apenas uma etapa da recuperação.','Esboce um registro mensal para acompanhar as mudas.'],
['Uma encosta perdeu seu capim e seus arbustos. Depois da chuva apareceram sulcos no solo exposto.','O que os sulcos indicam?','A água removeu parte do solo','A chuva plantou uma nova mata','Não há descrição de plantio.','Como a cobertura vegetal pode proteger o solo?','Folhas amortecem gotas e raízes ajudam a manter o solo no lugar.','Os sulcos surgiram após a chuva sobre solo exposto.','Compare o que observaria numa encosta vegetada e numa encosta exposta.'],
['Num terreno, uma única variedade de árvore substituiu um conjunto diverso de plantas nativas.','Qual transformação foi descrita?','Houve redução da variedade de plantas cultivadas no trecho','O trecho passou a ter mais espécies de plantas','A nova área é formada por uma única variedade.','Por que contar apenas o número de troncos pode enganar?','Muitos troncos podem pertencer à mesma espécie.','Diversidade envolve variedade e não apenas quantidade de indivíduos.','Indique dois dados para comparar a vegetação antes e depois.'],
['Dois bosques estavam separados por um pasto. Moradores plantaram uma faixa contínua de vegetação ligando os bosques.','Que função a faixa pode exercer?','Conectar habitats','Separar ainda mais os bosques','A faixa é contínua entre os bosques.','Que sinal indicaria uso da conexão pelos animais?','Registros de passagem ao longo da faixa, como pegadas ou imagens.','A faixa oferece um caminho vegetado entre os dois trechos.','Crie uma legenda para um mapa que mostre os dois bosques e a faixa.']
]],
['Espaço urbano',exam,'O espaço urbano concentra moradias, serviços, comércio, indústrias e circulação. A distribuição desses recursos varia entre bairros.','Um terminal de ônibus pode ligar bairros residenciais a escolas e locais de trabalho.','Pergunte quais atividades e deslocamentos aparecem na paisagem.',[
['Ao redor da estação há padarias, farmácias e escritórios. Pela manhã, muitos passageiros descem ali para trabalhar.','Qual uso se destaca nesse trecho?','Comércio e serviços','Cultivo extensivo de grãos','O relato cita estabelecimentos comerciais e escritórios.','Como a estação se relaciona com os estabelecimentos?','Facilita o acesso de clientes e trabalhadores.','A chegada de passageiros coincide com o início da jornada.','Explique um possível efeito de uma nova linha de ônibus nesse trecho.'],
['Dois bairros têm a mesma população. Um deles possui biblioteca e quadra pública. No outro, os jovens viajam para usar esses equipamentos.','Qual diferença aparece?','A oferta de equipamentos públicos','O número de moradores','O texto informa populações iguais.','Que dado ajudaria a medir a diferença de acesso?','O tempo ou a distância até os equipamentos em cada bairro.','Os jovens de um bairro precisam viajar.','Proponha um critério para escolher o local de uma nova biblioteca.'],
['Um galpão industrial deixou de funcionar e sua estrutura passou a abrigar um centro cultural.','O que mudou no galpão?','A função do espaço','A localização do bairro','O prédio foi reaproveitado no local.','Que elementos podem permanecer apesar da mudança de função?','A estrutura, a fachada ou outros vestígios da construção.','O novo centro aproveita uma estrutura já existente.','Escreva uma legenda para duas fotos do galpão em épocas diferentes.'],
['No bairro da escola, apartamentos ocupam os andares superiores e lojas funcionam no térreo.','Como se caracteriza o uso dos edifícios?','Há uso residencial e comercial','Todos os andares têm a mesma função','O térreo e os andares superiores têm usos distintos.','Que deslocamento pode ser encurtado nesse arranjo?','Algumas compras podem ser feitas perto da moradia.','Moradia e lojas estão no mesmo edifício.','Descreva uma vantagem e um desafio para quem mora ali.'],
['Um mapa mostra bairros ligados ao centro por avenidas e linhas de ônibus. Uma ponte conecta as duas margens do rio.','Que função a ponte exerce?','Permite a circulação entre as margens','Impede todo contato entre bairros','A ponte conecta áreas antes separadas pela água.','O que pode ocorrer com trajetos durante um bloqueio da ponte?','Podem ficar mais longos se os usuários precisarem de outras travessias.','A ponte faz parte da rede de circulação.','Explique que informações incluir em um mapa de desvio.']
]],
['Desafios socioambientais rurais e urbanos',exam,'Problemas como erosão, alagamentos, resíduos e poluição afetam pessoas e ambientes. Soluções exigem investigar causas, áreas atingidas e responsabilidades coletivas.','Pisos permeáveis favorecem infiltração e podem complementar a drenagem urbana.','Siga o caminho da água e observe quem é afetado.',[
['Depois da chuva, uma rua asfaltada alaga. A praça vizinha tem canteiros onde parte da água penetra no solo.','O que diferencia os canteiros?','Maior possibilidade de infiltração','Impermeabilização completa','O texto diz que a água penetra no solo.','Como a impermeabilização pode favorecer alagamentos?','Mais água escoa pela superfície em pouco tempo.','Na praça, parte da chuva infiltra.','Combine duas medidas para reduzir o alagamento e explique uma delas.'],
['Uma nascente no campo alimenta o rio que abastece a cidade. A retirada de mata próxima deixou terra solta junto à água.','Por que a cidade deve acompanhar a situação?','O abastecimento depende do mesmo rio','A água do campo nunca chega à cidade','O rio da nascente abastece a cidade.','Como a perda de solo pode afetar o rio?','Sedimentos podem aumentar a turbidez e se acumular no leito.','A água conecta diferentes trechos da bacia.','Proponha uma ação conjunta entre moradores do campo e da cidade.'],
['Moradores encontram embalagens perto de um córrego. Em alguns trechos, a coleta de resíduos é irregular.','Qual fator deve ser investigado?','A cobertura do serviço de coleta','A cor da pintura das casas','A pintura não explica o destino dos resíduos no relato.','Por que culpar somente moradores deixa uma parte do problema de fora?','É preciso verificar se existe serviço regular e acessível de coleta.','O relato informa falhas na oferta de um serviço.','Proponha uma ação pública e uma ação comunitária complementares.'],
['Em um sítio, a água da chuva corre por linhas de plantio que descem uma encosta. Após tempestades aparecem canais de erosão.','Qual processo merece atenção?','A retirada de solo pela água','A construção de apartamentos','Não há construção urbana descrita.','Como linhas de plantio em curvas de nível podem ajudar?','Podem reduzir a velocidade do escoamento encosta abaixo.','Os canais acompanham o caminho da água.','Compare duas práticas que ajudem a conservar o solo do sítio.'],
['Em uma região, esgoto sem tratamento chega ao rio tanto de casas isoladas quanto de um bairro urbano.','Que necessidade é compartilhada?','Soluções de saneamento adequadas a cada local','Construir a mesma rede em qualquer condição','As condições de ocupação e distância variam.','Por que soluções podem variar entre casas dispersas e um bairro denso?','A distância entre imóveis influencia as opções de coleta e tratamento.','O problema é comum, mas a distribuição das moradias é diferente.','Escreva um pedido à prefeitura com uma informação que precisa ser levantada.']
]]
];
for (const row of geography) cases(geo,...row);
const genres=[
['Mundo dos quadrinhos',test,'As histórias em quadrinhos combinam quadros, desenhos, balões, legendas e recursos gráficos. A passagem entre quadros convida o leitor a inferir movimentos e intervalos.','Em um quadro aparece um copo na beirada da mesa. No seguinte lê-se “CRASH!”. O leitor pode inferir a queda do copo.','Leia palavras, gestos, expressões e espaços entre os quadros.',[
['Quadro 1: Nina segura uma caixa fechada. Quadro 2: duas orelhas surgem pela tampa. Quadro 3: ela sorri e diz “Achei você!”.','O que cria a expectativa?','A revelação gradual do conteúdo da caixa','A explicação completa no primeiro quadro','A caixa começa fechada.','O que o leitor infere ao ver as orelhas?','Que há provavelmente um animal dentro da caixa.','A imagem antecipa uma descoberta antes da fala final.','Escreva um quarto quadro com uma ação coerente e um balão curto.'],
['Na tira, o balão de fala aponta para Léo. Dentro dele está “Estou calmo”. Ao mesmo tempo, suas mãos tremem e há gotas de suor na testa.','Que relação há entre fala e desenho?','A imagem põe em dúvida a fala','A imagem confirma total tranquilidade','Tremor e suor sugerem tensão.','Como essa diferença pode produzir humor?','O leitor percebe um sentimento diferente daquele que o personagem declara.','O corpo fornece pistas além do texto do balão.','Crie uma fala e uma indicação de gesto que produzam efeito semelhante.'],
['No primeiro quadro, um despertador aparece silencioso. No seguinte, “TRIIIIM” ocupa quase toda a página e o personagem pula da cama.','O que “TRIIIIM” representa?','O som do despertador','Uma fala do narrador','A palavra imita um som.','O que o tamanho das letras acrescenta à cena?','Pode sugerir intensidade, destaque e o susto causado pelo toque.','A palavra fica grande justamente quando o personagem salta.','Roteirize dois quadros usando outra onomatopeia e descreva sua posição.'],
['Uma legenda retangular diz “Na manhã seguinte”. Abaixo, vemos a mesma rua iluminada pelo sol.','Qual é a função da legenda?','Indicar uma passagem de tempo','Reproduzir uma fala dirigida ao sol','A expressão situa os acontecimentos no tempo.','Que pista visual reforça a legenda?','A mudança na iluminação da rua sugere a manhã.','A informação verbal e a luz se complementam.','Crie duas legendas para mostrar um salto de tempo em uma história.'],
['Em um quadro, a menina levanta a mão para bater à porta. No quadro seguinte, uma pessoa abre a porta. O gesto de bater não aparece.','O que ocorre entre os quadros?','O leitor pode inferir uma ação omitida','O leitor precisa ignorar a sequência','O gesto inicial e a porta aberta se relacionam.','Qual ação intermediária é provável?','A menina pode ter batido e alguém ter ouvido.','A passagem entre as imagens permite completar a ação.','Planeje três quadros e omita uma ação que o leitor possa reconstruir.']
]],
['Crônica',test,'A crônica costuma partir de um episódio cotidiano e desenvolver um olhar pessoal, reflexivo ou bem-humorado. Narrador, detalhes e desfecho ajudam a construir esse olhar.','Um atraso de ônibus pode virar uma crônica sobre as conversas que só acontecem enquanto se espera.','Pergunte o que tornou especial um acontecimento comum.',[
['“O ônibus atrasou. Pela primeira vez, aprendi o nome da senhora que esperava comigo havia um ano.”','Qual fato cotidiano inicia o trecho?','O atraso do ônibus','Uma viagem de avião','O narrador espera no ponto de ônibus.','Que contraste dá sentido à descoberta?','As pessoas se viam havia muito tempo e só conversaram por causa do atraso.','O atraso muda a forma como o narrador percebe a companhia.','Desenvolva a cena em primeira pessoa e termine com uma pequena reflexão.'],
['“Meu pai declarou guerra ao despertador. Perdeu de novo, às seis em ponto.”','Que efeito a linguagem produz?','Humor ao tratar o despertar como uma disputa','Uma notícia sobre uma batalha real','O adversário é um despertador.','Que palavra reforça a ideia de repetição?','A expressão “de novo” sugere que isso já ocorreu outras vezes.','Um hábito diário recebe linguagem de disputa.','Conte outra pequena contrariedade cotidiana com humor.'],
['“A padaria fechou para reforma. Só então percebi que meu relógio da manhã era o cheiro do pão.”','Que detalhe sensorial organiza a lembrança?','O cheiro do pão','A cor de um relógio','A referência central é ao cheiro.','Por que o cheiro funciona como relógio para o narrador?','O aroma acompanhava a rotina matinal e ajudava a marcar o tempo.','A ausência da padaria revela a importância de um hábito.','Escreva uma crônica curta sobre um som ou cheiro que marque sua rotina.'],
['“Durante o apagão, as janelas da rua se encheram de conversa. Quando a luz voltou, a rua pareceu mais silenciosa.”','O que torna o final inesperado?','A volta da luz coincide com menos conversa','O apagão impede qualquer encontro','O texto descreve conversa durante o apagão.','Que reflexão sobre a convivência o trecho permite?','Uma interrupção da rotina pode aproximar vizinhos.','As janelas cheias de conversa contrastam com o silêncio posterior.','Acrescente um diálogo entre dois vizinhos durante o apagão.'],
['“Troquei de banco na praça para fugir das migalhas. O pardal trocou comigo. Devia achar que éramos uma equipe.”','Que traço indica o ponto de vista do narrador?','Ele imagina o que o pardal pensaria','Ele apresenta uma pesquisa sobre aves','O narrador comenta uma situação vivida.','Que recurso torna a cena mais leve?','A atribuição bem-humorada de uma intenção ao pardal.','O narrador interpreta o gesto da ave como parceria.','Reescreva o episódio do ponto de vista de outra pessoa na praça.']
]],
['Artigo de opinião',exam,'Um artigo de opinião defende uma tese com argumentos, exemplos e evidências. A introdução situa o tema, o desenvolvimento sustenta a posição e a conclusão a retoma ou propõe um encaminhamento.','Tese: a escola deveria ampliar o horário da biblioteca. Argumento: alunos de turnos diferentes ganhariam mais oportunidades de leitura.','Separe a posição defendida das razões oferecidas.',[
['“A escola deveria ampliar o horário da biblioteca. Muitos estudantes só conseguem visitá-la depois da última aula.”','Qual é a tese?','A escola deveria ampliar o horário da biblioteca','Muitos estudantes só chegam depois da aula','Essa informação justifica a proposta.','Como a segunda frase sustenta a primeira?','Ela apresenta uma dificuldade de acesso que a ampliação ajudaria a resolver.','A primeira frase propõe uma mudança e a segunda oferece uma razão.','Escreva outro argumento para a tese e uma conclusão coerente.'],
['“Defendo que a praça receba mais bancos. Na pesquisa do grêmio, 32 de 40 entrevistados disseram não encontrar lugar para sentar.”','Qual recurso apoia a opinião?','Um dado de pesquisa','Uma previsão sem fundamento','A quantidade de entrevistados e respostas está indicada.','Que limite da pesquisa deve ser considerado?','Os dados descrevem os entrevistados, que podem não representar todos os usuários.','O texto informa o tamanho do grupo consultado.','Redija um parágrafo que use o dado sem generalizar para toda a cidade.'],
['“Algumas pessoas consideram o recreio longo demais. No entanto, ele permite descansar e conversar antes da próxima aula.”','Que expressão introduz uma oposição?','No entanto','Antes da próxima aula','Essa expressão situa um acontecimento no tempo.','Qual posição contrária o autor reconhece?','A de que o recreio seria longo demais.','A segunda frase introduz uma razão favorável à pausa.','Escreva um parágrafo que reconheça uma objeção e responda a ela.'],
['“Manter a horta exige trabalho. Por isso, proponho uma escala semanal entre as turmas.”','Que relação “por isso” expressa?','Uma proposta decorrente da necessidade de trabalho','Uma comparação entre duas hortas','Não há duas hortas em comparação.','Como tornar a proposta mais concreta?','Explicar quais tarefas caberiam às turmas e como se distribuiriam na semana.','O conector liga a necessidade de trabalho a uma solução.','Redija a conclusão de um artigo sobre como cuidar da horta escolar.'],
['“Os murais da escola deveriam expor produções de todas as turmas. Assim, mais estudantes conheceriam projetos dos colegas.”','Qual resultado esperado funciona como argumento?','Mais estudantes conheceriam projetos dos colegas','A escola já aboliu os murais','O texto propõe usar os murais.','Que exemplo poderia fortalecer o argumento?','Uma mostra de ciências no mural poderia apresentar descobertas de uma turma às demais.','A justificativa aponta um possível benefício coletivo.','Escreva um artigo curto com tese, dois argumentos e conclusão sobre os murais.']
]]
];
for(const row of genres) cases(writing,...row);
// Questões com interação de associação, ordenação e leitura de imagens.
function extra(subject,topic,localId,item){
 const lesson=lessons.find(l=>l.subject===subject && l.topic===topic);
 questions.push({...lesson,level:'Intermediário',id:subject+'-'+localId,...item});
}
extra(pt,'Morfemas gramaticais','associar-morfemas',{
 type:'match',prompt:'Associe os elementos de cantávamos. Na ordem 1. cant-, 2. -va-, 3. -mos, indique as letras das funções. A = pessoa e número, B = radical, C = tempo e modo. Use vírgulas, como A,B,C.',
 answer:'B,C,A',explanation:'Cant- concentra o sentido, -va- expressa tempo e modo e -mos indica primeira pessoa do plural.',steps:['Reconheça o sentido de cantar em cant-.','Localize o passado habitual em -va- e a pessoa nós em -mos.']});
extra(writing,'Artigo de opinião','ordenar-opiniao',{
 type:'order',prompt:'Ordene os trechos em introdução, desenvolvimento e conclusão. A. Portanto, pedimos que o clube seja criado. B. A escola deveria criar um clube de leitura. C. Encontros semanais ajudariam a trocar indicações de livros. Responda com as letras separadas por vírgulas.',
 answer:'B,C,A',explanation:'B apresenta a tese, C oferece um argumento e A retoma a proposta.',steps:['Localize a posição defendida.','Encontre a razão que sustenta essa posição.','Identifique o encerramento marcado por “portanto”.']});
extra(pt,'Leitura e interpretação textual','leitura-bilhete',{
 type:'text',prompt:'Leia o bilhete. “Rui, deixe o regador perto da horta depois de usá-lo. Obrigada, Lia.” Quem assina o pedido? Escreva apenas o nome.',answer:'Lia',
 explanation:'Lia assina ao final do bilhete. Rui é o destinatário.',steps:['Observe a primeira palavra, que chama o destinatário.','Leia o nome que vem depois do agradecimento.']});
function landscape(split) {
 const shapes='<rect width="360" height="150" fill="#e6f5ec"/><path d="M0 75 Q70 0 160 70 T360 55 V150 H0Z" fill="#a4cda7"/><rect x="0" y="92" width="360" height="58" fill="#93b675"/>';
 const trees=[25,52,79,106,133,217,244,271,298,325].map(x=>'<rect x="'+(x-3)+'" y="60" width="6" height="39" fill="#805b42"/><circle cx="'+x+'" cy="57" r="16" fill="#337755"/>').join('');
 const road='<path d="M155 0h49l-9 150h-65z" fill="#68757e"/><path d="M181 0l-19 150" fill="none" stroke="white" stroke-width="3" stroke-dasharray="8 9"/>';
 const farm='<rect x="135" y="72" width="65" height="48" fill="#f7ddae"/><path d="M124 74l43-38 44 38z" fill="#a05038"/><path d="M220 115h120m-123 9h128m-136 10h142" stroke="#997044" stroke-width="4"/>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 150">'+shapes+trees+(split?road:farm)+'</svg>');
}
extra(geo,'Ação humana na vegetação','interpretar-fragmentacao',{type:'image',image:landscape(true),prompt:'Observe o desenho. Que elemento separa os dois conjuntos de árvores? Responda com uma palavra.',answer:'estrada',options:['estrada','ponte','muro'],explanation:'A estrada forma uma faixa pavimentada entre os trechos de vegetação.',steps:['Observe os dois grupos de árvores.','Identifique a pista com sinalização entre eles.'],mistakes:{ponte:'A faixa percorre o solo e não atravessa um rio.',muro:'A sinalização central é típica de uma pista.'}});
extra(geo,'Espaço rural','interpretar-paisagem',{type:'image',image:landscape(false),prompt:'Observe a paisagem ilustrada. Qual elemento, junto à casa, sugere uso agrícola?',answer:'Os canteiros de cultivo',options:['Os canteiros de cultivo','Uma avenida movimentada','Uma estação de metrô'],explanation:'As linhas paralelas no solo representam canteiros organizados para o plantio.',steps:['Localize a casa e observe o terreno ao lado.','Identifique como o solo foi organizado.'],mistakes:{'Uma avenida movimentada':'A imagem mostra linhas de cultivo junto à casa.','Uma estação de metrô':'O desenho representa um terreno cultivado.'}});
const geoMaps=[
 ['Espaço rural','Propriedade → produção de leite → transporte → indústria urbana → consumidor'],
 ['Ação humana no clima','Menos árvores → menos sombra e transpiração → possível aquecimento local'],
 ['Ação humana na vegetação','Estrada → divisão da mata → fragmentos isolados → dificuldade de deslocamento'],
 ['Espaço urbano','Bairros residenciais → redes de transporte → locais de trabalho, educação e lazer'],
 ['Desafios socioambientais rurais e urbanos','Solo exposto → erosão → sedimentos no rio → efeitos a jusante']
];
for(const [topic,map] of geoMaps){
 const lesson=lessons.find(l=>l.subject===geo&&l.topic===topic);
 lesson.summary+=' Mapa de relações: '+map+'.';
}
for(let chapter=7;chapter<=12;chapter++){
 lessons.push({subject:'Inglês',topic:'Capítulo '+chapter,stages:chapter<=9?test:exam,summary:'O professor pode cadastrar o material e o vocabulário deste capítulo para liberar o estudo.',example:'',pending:true});
}

