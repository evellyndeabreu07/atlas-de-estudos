import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../public/store.js';
import provision from '../netlify/functions/add-student.mjs';
import publicSettings from '../netlify/functions/config.mjs';

class MemoryStorage {
  values=new Map();
  get length(){return this.values.size;}
  key(i){return [...this.values.keys()][i]??null;}
  getItem(k){return this.values.get(k)??null;}
  setItem(k,v){this.values.set(k,String(v));}
  removeItem(k){this.values.delete(k);}
}
test('demo: autenticação, turma, histórico, retomada e avaliação',async()=>{
  globalThis.localStorage=new MemoryStorage();
  globalThis.sessionStorage=new MemoryStorage();
  assert.equal(await store.init(),null);
  await store.demo('teacher');
  const first=(await store.students())[0];
  const student=await store.addStudent('Bia','bia@example.invalid','test-only-password');
  await store.saveStudent(student.id,'Beatriz');
  await store.put('questions',{id:'questão 1',prompt:'Qual o resultado?'});
  await store.put('tasks',{id:'t',title:'Ler e responder',done:false},student.id);
  await store.logout();
  await assert.rejects(store.login(student.email,'incorreta',true));
  assert.equal((await store.login(student.email,'test-only-password',true)).name,'Beatriz');
  await assert.rejects(store.students());
  await assert.rejects(store.clearProgress(student.id));
  await assert.rejects(store.put('settings',{id:'s'}));
  await assert.rejects(store.list('attempts',first.id));
  assert.equal((await store.list('questions'))[0].id,'questão 1');
  const [task]=await store.list('tasks');
  await assert.rejects(store.put('tasks',{...task,title:'Troca'}));
  await store.put('tasks',{...task,done:true});
  const attempt=await store.put('attempts',{id:'hist/1',correct:null,response:'Texto'});
  await assert.rejects(store.put('attempts',{...attempt,correct:true}));
  await assert.rejects(store.remove('attempts',attempt.id));
  await store.put('drafts',{id:'aberta',text:'Meu rascunho'});
  await store.init();
  assert.equal((await store.list('drafts'))[0].text,'Meu rascunho');
  await store.remove('drafts','aberta');
  assert.equal((await store.list('attempts')).length,1);
  await store.demo('teacher');
  await store.put('attempts',{...attempt,correct:true,feedback:'Bom argumento'},student.id);
  await store.logout(); await store.login(student.email,'test-only-password',true);
  assert.equal((await store.list('attempts'))[0].feedback,'Bom argumento');
  await store.demo('teacher');
  await store.clearProgress(student.id);
  assert.deepEqual(await store.list('attempts',student.id),[]);
  assert.equal((await store.list('tasks',student.id))[0].done,false);
  assert.equal((await store.list('questions')).length,1);
});

test('Netlify valida a identidade e a função no servidor antes do cadastro',async t=>{
  process.env.SUPABASE_URL='https://atlas-test.supabase.co';
  process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';
  process.env.SUPABASE_SERVICE_ROLE_KEY='sb_secret_fixture';
  const original=globalThis.fetch;
  t.after(()=>{globalThis.fetch=original;});
  let role='student',created;
  globalThis.fetch=async(url,options)=>{
    if(url.endsWith('/auth/v1/user'))return Response.json({id:'teacher-1'});
    if(url.includes('/atlas_profiles?'))return Response.json([{role}]);
    if(url.endsWith('/admin/users')) {
      assert.equal(options.headers.apikey,process.env.SUPABASE_SERVICE_ROLE_KEY);
      created=JSON.parse(options.body);return Response.json({id:'new-id',email:created.email});
    }
    throw Error('URL inesperado');
  };
  function request(){return new Request('https://school.invalid/api',{method:'POST',headers:{authorization:'Bearer fixture'},body:JSON.stringify({
    name:'Bia',email:'bia@example.invalid',password:'test-only-password',role:'teacher',teacher_id:'other'
  })});}
  assert.equal((await provision(request())).status,403);
  assert.equal(created,undefined);
  role='teacher';
  assert.equal((await provision(request())).status,201);
  assert.deepEqual(created.app_metadata,{atlas_role:'student',atlas_teacher:'teacher-1',atlas_name:'Bia'});
  assert.equal((await provision(new Request('https://school.invalid/api',{method:'POST'}))).status,401);
  const publicData=await(await publicSettings(new Request('https://school.invalid/config'))).json();
  assert.deepEqual(publicData,{url:process.env.SUPABASE_URL,key:process.env.SUPABASE_PUBLISHABLE_KEY});
  process.env.SUPABASE_PUBLISHABLE_KEY=process.env.SUPABASE_SERVICE_ROLE_KEY;
  assert.equal((await publicSettings(new Request('https://school.invalid/config'))).status,503);
});
