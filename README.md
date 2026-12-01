# Atlas de Estudos · 6º ano

Cada aluno tem um professor responsável pelas cinco disciplinas. No modo escolar, o Supabase compartilha o histórico entre aparelhos. Na demonstração, dados e arquivos ficam no navegador.

## Abrir a demonstração

1. Extraia todo o ZIP e abra um terminal na pasta do arquivo `server.mjs`.
2. Com Node.js 22 ou superior, execute `node server.mjs`. A demonstração dispensa instalação de pacotes.
3. Abra **http://127.0.0.1:4173**. Escolha **Como aluno**, responda uma atividade, saia e escolha **Como professor** para conferir o histórico do mesmo aluno.
4. Para acessar um aluno criado pelo professor da demonstração, use o e-mail e a senha cadastrados e marque **Usar conta criada na demonstração**. O login comum usa o Supabase.
5. Para encerrar o servidor, pressione Ctrl+C.

## Arquivos entregues

| Caminho | Conteúdo |
| --- | --- |
| `public/` | Interface responsiva, temas, modos de estudo, editor de redação e painéis |
| `public/bank.js` | 665 exercícios de dez formatos, 33 tópicos com conteúdo e seis capítulos reservados para Inglês |
| `public/core.js` e `public/flashcards.js` | Correção, seleção das revisões, cartões, XP e calendário |
| `public/store.js` | Autenticação, sincronização, persistência e materiais |
| `supabase/schema.sql` | Perfis, registros, políticas de acesso, funções e armazenamento privado |
| `netlify/functions/` | Configuração pública e cadastro administrativo de alunos |
| `netlify.toml` | Publicação, funções e cabeçalhos HTTP |
| `tests/` e `checks/` | Testes reproduzíveis de dados, permissões e navegação |

## Publicação · Supabase e Netlify

### 1. Preparar o banco

1. Crie um projeto na conta Supabase da escola. Escolha a região e guarde a senha do banco no gerenciador de senhas da instituição.
2. Em **SQL Editor**, execute o arquivo completo `supabase/schema.sql` **uma vez, em um projeto novo**. Ele cria `atlas_profiles`, `atlas_records`, índices, funções, políticas de segurança por linha e o bucket privado `atlas-materials`.
3. Confira se a Data API está habilitada e expõe o esquema `public`. Em Authentication, habilite e-mail e senha e desative o cadastro público de novos usuários. O professor cadastra os alunos por uma função administrativa.
4. Localize a URL HTTPS do projeto, a chave publicável e a chave secreta de servidor. O projeto aceita as chaves modernas e as legadas anon/service_role. [Documentação das chaves do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)

### 2. Criar o primeiro professor

1. No painel do Supabase, em **Authentication → Users → Add user**, crie a conta do professor com um e-mail válido e senha exclusiva. Confirme a conta pelo painel e copie seu UUID.
2. No SQL Editor, execute a consulta abaixo substituindo o UUID e o nome. O e-mail será obtido de Authentication.

```sql
insert into public.atlas_profiles (id,role,teacher_id,name,email)
select id,'teacher',null,'Nome do professor',email
from auth.users
where id='00000000-0000-0000-0000-000000000000'::uuid
returning id,name,role;
```

3. Confira se a consulta retornou uma linha com o nome esperado e o papel `teacher`. Repita para cada professor adicional. Os alunos de um professor ficam isolados dos demais.

### 3. Publicar a aplicação

1. Coloque os arquivos extraídos em um repositório Git da escola. Preserve a estrutura com `netlify.toml`, `package.json`, `public/` e `netlify/` no mesmo nível.
2. Na Netlify, escolha **Add new project → Import an existing project**, conecte o provedor Git e selecione esse repositório. O diretório base é a pasta do `netlify.toml`. Deixe vazio o comando de build. A publicação usa `public` e as funções usam `netlify/functions`, conforme o arquivo. [Configuração oficial da Netlify](https://docs.netlify.com/build/configure-builds/file-based-configuration/)
3. Em **Environment variables**, configure as variáveis abaixo para **Functions** no contexto de produção. Para previews com dados fictícios, use um projeto Supabase de teste.

| Variável | Valor |
| --- | --- |
| `SUPABASE_URL` | URL do projeto, como `https://SEU-PROJETO.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Chave publicável do projeto. Como alternativa legada, use `SUPABASE_ANON_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave secreta de servidor ou chave service_role. Configure exclusivamente no ambiente da função |

4. Inicie o deploy. Após alterar variáveis, faça um novo deploy. A importação do repositório também publica as funções necessárias ao login escolar.
5. Em **Authentication → URL Configuration** do Supabase, ajuste a **Site URL** para o endereço HTTPS definitivo da Netlify. Acesse `/.netlify/functions/config` no site e confira se a resposta contém a URL e a chave pública.
6. Entre no site com a conta de professor. Em **Alunos**, cadastre o primeiro estudante e entregue as credenciais diretamente ao responsável. Caso a escola utilize um domínio próprio para a API do Supabase, inclua essa origem em `connect-src` no `netlify.toml`.

### 4. Conferir dois aparelhos

Use contas fictícias no primeiro ensaio. No computador do professor, atribua uma tarefa de Matemática para hoje. No celular, entre com a conta do aluno e confirme que a tarefa apareceu.

1. Responda uma questão incorretamente, leia a explicação, clique em **Refazer questão** e registre a nova resposta.
2. Escreva outra resposta, clique em **Salvar e sair**, recarregue e continue a atividade. **Reiniciar atividade** inicia uma nova sessão e preserva as tentativas anteriores.
3. No computador, clique em **Atualizar dados**. Em **Relatórios**, filtre o aluno e confira as tentativas e o tempo registrado. Para um texto discursivo, use **Avaliar** e registre um comentário. Confira a devolutiva em **Meu desempenho** no celular.
4. Finalize um **Simulado** para conferir o gabarito. No painel docente, teste **Exportar CSV** e **Gerar PDF**. Escolha **Salvar como PDF** na janela de impressão.
5. Entre como outro estudante para conferir o isolamento. Teste **Limpar progresso** somente com o aluno fictício escolhido e confira o nome na confirmação.

## Estudo e administração

- **Aprender** apresenta resumos e exemplos. Os capítulos 7–9 de Inglês pertencem ao teste e 10–12 à prova. O professor pode cadastrar conteúdo e exercícios do livro, anexar PDF, TXT, PNG, JPG ou WebP de até 10 MB e criar atividades de tradução, associação, construção de frases, interpretação, gramática e vocabulário.
- **Treinar** oferece exercícios e flashcards, com explicação e avanço manual. Frações equivalentes são aceitas em respostas numéricas, exceto quando a forma irredutível é exigida.
- **Revisar erros** prioriza questões erradas e assuntos com aproveitamento abaixo de 50%. No treino, os acertos retornam à prioridade depois de 1, 2, 4, 8, 16 e até 30 dias. Os filtros de nível e assunto também se aplicam à revisão.
- **Simulado** escolhe até dez questões disponíveis para os filtros. O gabarito aparece ao terminar. Redações e respostas discursivas recebem avaliação manual.
- **Cronograma** começa em 30/11/2026, com sessões de 35 minutos e intervalos de 10. As avaliações são Português e Redação em 14/12, Geografia em 15/12, Matemática em 16/12 e Inglês em 17/12. O professor ajusta essas datas e os tempos, além de atribuir conteúdos com prazo.
- **Gamificação** concede 3 XP por tentativa, mais 5 por acerto, 2 por revisão e 15 por atividade concluída. A cada 100 XP o aluno sobe um nível.
- **Tempo ativo** conta na leitura e nas questões com a aba visível e em foco. Pausa após 60 segundos sem interação. Os blocos são gravados aproximadamente a cada dez segundos. Fechar o navegador abruptamente pode perder o último bloco.
- **Histórico** mantém cópias do enunciado e da resposta enviada. Alterar um exercício posteriormente preserva esse registro. Dados iniciais são distribuídos no código e personalizações são salvas por turma no banco.

## Reproduzir os testes

1. Na raiz da aplicação, execute `node --test`. São verificados currículo, frações, revisão, calendário, armazenamento e autorização das funções.
2. Para incluir a prova de isolamento em PostgreSQL, instale `@electric-sql/pglite` no ambiente de testes, defina `ATLAS_PGLITE=@electric-sql/pglite` e execute o comando novamente. O teste aplica o SQL real e simula identidades de duas turmas. Sem a variável, ele será indicado como ignorado.
3. Para testar as telas, inicie `node server.mjs`. Em outro terminal, instale `npm install --no-save playwright`, execute `npx playwright install chromium` e depois `node checks/browser.mjs`. Use `ATLAS_BROWSER` para indicar um navegador instalado ou `ATLAS_URL` para testar a demonstração em outro endereço.
4. O teste de navegador usa um contexto temporário. A validação escolar pela internet exige o deploy e as contas do projeto de destino.
