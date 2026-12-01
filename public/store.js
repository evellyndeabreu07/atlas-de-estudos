const root = 'atlas.v1.';
const shared = new Set(['questions', 'materials', 'settings']);
const personal = new Set(['attempts', 'drafts', 'time', 'access', 'activities', 'tasks']);
const history = new Set(['attempts', 'access', 'time']);
const completion = ['done', 'completed', 'status', 'completedAt'];
const teacherId = 'demo-teacher';
const studentId = 'demo-student';
let profile, config, refresh;

function read(key, fallback, storage = localStorage) {
  const value = storage.getItem(root + key);
  return value === null ? fallback : JSON.parse(value);
}
function write(key, value, storage = localStorage) {
  storage.setItem(root + key, JSON.stringify(value));
}
function session() { return read('session', null, sessionStorage); }
function roster() {
  return read('roster', [
    { id: teacherId, name: 'Marina Costa', role: 'teacher', teacher_id: null, email: 'professora@example.invalid' },
    { id: studentId, name: 'Alex Silva', role: 'student', teacher_id: teacherId, email: 'aluno@example.invalid' }
  ]);
}
function requireTeacher() {
  if (profile?.role !== 'teacher') throw new Error('Esta ação exige um perfil de professor.');
}
function keyPrefix(owner, kind) { return root + 'row/' + encodeURIComponent(owner) + '/' + kind + '/'; }
function target(kind, owner, writing = false) {
  if (!profile || (!shared.has(kind) && !personal.has(kind))) throw new Error('Acesso inválido.');
  const classId = profile.teacher_id || profile.id;
  const id = owner || (shared.has(kind) ? classId : profile.id);
  if (shared.has(kind) && (id !== classId || (writing && profile.role !== 'teacher'))) throw new Error('Acesso negado.');
  if (personal.has(kind) && profile.role === 'student' && id !== profile.id) throw new Error('Acesso negado.');
  if (personal.has(kind) && session()?.demo && !roster().some(p => p.id === id && p.teacher_id === classId)) throw new Error('Selecione um aluno da sua turma.');
  return id;
}
async function configuration() {
  if (config) return config;
  const res = await fetch('/.netlify/functions/config', {cache:'no-store'});
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) throw new Error('O acesso online exige a configuração do Supabase na Netlify. A demonstração está disponível neste aparelho.');
  const data = await res.json();
  if (!data.url || !data.key) throw new Error('O acesso online ainda não foi configurado.');
  return config = data;
}
async function request(path, {method = 'GET', body, token, headers = {}} = {}) {
  const cfg = await configuration();
  const options = {method, headers:{apikey:cfg.key, ...headers}, cache:'no-store'};
  if (token) options.headers.Authorization = 'Bearer ' + token;
  if (body instanceof Blob) { options.body = body; options.headers['Content-Type'] = body.type; }
  else if (body !== undefined) { options.body = JSON.stringify(body); options.headers['Content-Type'] = 'application/json'; }
  const response = await fetch(cfg.url + path, options);
  const raw = await response.text();
  if (!response.ok) {
    let data = {}; try { data = JSON.parse(raw); } catch {}
    let message = data.message || data.error_description || data.msg || 'Não foi possível salvar ou carregar os dados.';
    if (data.error_code === 'invalid_credentials') message = 'E-mail ou senha incorretos.';
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return raw ? JSON.parse(raw) : null;
}
function saveToken(data) {
  write('session', {token:data.access_token, refresh:data.refresh_token, expires:Date.now()+data.expires_in*1000, userId:data.user.id}, sessionStorage);
}
async function token() {
  const s = session();
  if (!s?.token) throw new Error('Entre novamente na sua conta.');
  if (s.expires > Date.now()+30000) return s.token;
  if (!refresh) {
    refresh = request('/auth/v1/token?grant_type=refresh_token', {method:'POST',body:{refresh_token:s.refresh}})
      .then(data=>{ if (session()?.refresh !== s.refresh) throw new Error('A sessão mudou.'); saveToken(data); return data.access_token; })
      .finally(()=>{refresh=null;});
  }
  return refresh;
}
async function online(path, options = {}) { return request(path, {...options, token:await token()}); }
async function rpc(name, body) { return online('/rest/v1/rpc/atlas_'+name, {method:'POST',body}); }
async function pages(path) {
  const records = [];
  for (let offset=0;;) {
    const page = await online(path+'&limit=500&offset='+offset);
    records.push(...page);
    if (!page.length) return records;
    offset += page.length;
  }
}
export async function init() {
  const s = session();
  if (!s) return profile = null;
  if (s.demo) return profile = roster().find(p=>p.id===s.userId) || null;
  try {
    const rows = await online('/rest/v1/atlas_profiles?select=*&id=eq.' + encodeURIComponent(s.userId));
    if (!rows.length) throw new Error('Sua conta ainda não foi vinculada a uma turma.');
    return profile = rows[0];
  } catch (err) {
    if ([400,401,403].includes(err.status)) { sessionStorage.removeItem(root+'session'); return profile=null; }
    throw err;
  }
}
export async function demo(role) {
  if (!['teacher','student'].includes(role)) throw new Error('Perfil inválido.');
  const id = role === 'teacher' ? teacherId : studentId;
  write('session', {demo:true,userId:id}, sessionStorage);
  return init();
}
async function passwordKey(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:210000,hash:'SHA-256'}, key, 256);
  return Array.from(new Uint8Array(bits), x=>x.toString(16).padStart(2,'0')).join('');
}
export async function login(email, password, localDemo=false) {
  email = email.trim().toLowerCase();
  const local = roster().find(p=>p.email===email && read('credential/'+p.id,null));
  if (localDemo) {
    if (!local) throw new Error("Conta de demonstração não encontrada.");
    const cred = read('credential/'+local.id,null);
    if (await passwordKey(password,cred.salt) !== cred.hash) throw new Error('E-mail ou senha incorretos.');
    write('session',{demo:true,userId:local.id},sessionStorage);
    return init();
  }
  const data = await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
  saveToken(data);
  try { return await init(); }
  catch (err) { sessionStorage.removeItem(root+'session'); profile=null; throw err; }
}
export async function logout() {
  try { if (session()?.token) await online('/auth/v1/logout?scope=local',{method:'POST'}); }
  finally { sessionStorage.removeItem(root+'session'); profile=null; }
}
export async function students() {
  requireTeacher();
  if (session().demo) return roster().filter(p=>p.teacher_id===profile.id);
  return pages('/rest/v1/atlas_profiles?select=*&teacher_id=eq.'+profile.id+'&order=name,id');
}
export async function addStudent(name,email,password) {
  requireTeacher();
  name=name.trim(); email=email.trim().toLowerCase();
  if (!name || name.length>120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length<8) throw new Error('Informe nome, e-mail válido e senha de pelo menos 8 caracteres.');
  if (session().demo) {
    const id=crypto.randomUUID(), salt=crypto.randomUUID(), hash=await passwordKey(password,salt);
    const all=roster();
    if (all.some(p=>p.email===email)) throw new Error('E-mail já cadastrado na demonstração.');
    const student={id,name,email,role:'student',teacher_id:profile.id};
    write('credential/'+id,{salt,hash});
    write('roster',[...all,student]);
    return student;
  }
  const res=await fetch('/.netlify/functions/add-student',{method:'POST',headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({name,email,password})});
  const data=await res.json();
  if (!res.ok) throw new Error(data.error || 'Não foi possível cadastrar o aluno.');
  return data;
}
export async function saveStudent(id,name) {
  requireTeacher(); name=name.trim();
  if (!name || name.length>120) throw new Error('Informe um nome de até 120 caracteres.');
  if (session().demo) {
    target('tasks',id);
    write('roster',roster().map(p=>p.id===id ? {...p,name} : p));
  } else await rpc('rename',{p_owner:id,p_name:name});
}
export async function list(kind,ownerId) {
  const owner=target(kind,ownerId);
  if (session().demo) {
    const prefix=keyPrefix(owner,kind), rows=[];
    for (let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if (key?.startsWith(prefix)) rows.push(JSON.parse(localStorage.getItem(key)));
    }
    return rows;
  }
  return (await pages('/rest/v1/atlas_records?select=id,payload&owner_id=eq.'+owner+'&kind=eq.'+kind+'&order=id')).map(row=>({...row.payload,id:row.id}));
}
export async function put(kind,obj,ownerId) {
  const owner=target(kind,ownerId,true), {id:inputId,...data}=obj, id=String(inputId ?? crypto.randomUUID());
  if (!id || id.length>512) throw new Error('Identificador inválido.');
  const saved={...data,id};
  if (session().demo) {
    const key=keyPrefix(owner,kind)+encodeURIComponent(id), previous=JSON.parse(localStorage.getItem(key));
    if (profile.role==='student' && history.has(kind) && previous) throw new Error('Registro de histórico já salvo.');
    if (profile.role==='student' && kind==='tasks') {
      const fields=new Set([...Object.keys(previous || {}),...Object.keys(saved)]);
      if (!previous || [...fields].some(k=>!completion.includes(k) && JSON.stringify(previous[k])!==JSON.stringify(saved[k]))) throw new Error('Tarefa protegida.');
    }
    localStorage.setItem(key,JSON.stringify(saved));
  } else await rpc('write',{p_owner:owner,p_kind:kind,p_id:id,p_data:data});
  return saved;
}
export async function remove(kind,id,ownerId) {
  const owner=target(kind,ownerId,true);
  if (profile.role==='student' && !['drafts','activities'].includes(kind)) throw new Error('Histórico protegido.');
  if (session().demo) localStorage.removeItem(keyPrefix(owner,kind)+encodeURIComponent(id));
  else await rpc('write',{p_owner:owner,p_kind:kind,p_id:String(id),p_data:{},p_delete:true});
}
export async function clearProgress(ownerId) {
  requireTeacher();
  const owner=target('tasks',ownerId,true);
  if (session().demo) {
    for (const kind of personal) {
      for (const row of await list(kind,owner)) {
        if (kind==='tasks') { const {completedAt,...task}=row; await put(kind,{...task,completed:false,done:false,status:'pending'},owner); }
        else await remove(kind,row.id,owner);
      }
    }
  } else await rpc('clear',{p_owner:owner});
}

function fileStore(mode,command) {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('atlas-demo-files',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result, tx=db.transaction('files',mode), action=command(tx.objectStore('files'));
      tx.oncomplete=()=>{db.close();resolve(action.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  });
}
export async function upload(file,chapter) {
  requireTeacher();
  if (!['application/pdf','image/png','image/jpeg','image/webp','text/plain'].includes(file.type) || file.size>10485760) throw new Error('Envie PDF, PNG, JPG, WebP ou TXT com até 10 MB.');
  const slug=String(chapter).replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,80)||'capitulo';
  const path=profile.id+'/'+slug+'/'+crypto.randomUUID()+'-'+file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100);
  if (session().demo) await fileStore('readwrite',s=>s.put(file,path));
  else await online('/storage/v1/object/atlas-materials/'+path,{method:'POST',body:file});
  return path;
}
export async function materialUrl(path) {
  if (!profile || typeof path!=='string' || !path.startsWith((profile.teacher_id || profile.id)+'/') || !/^[\w./-]+$/.test(path) || path.split('/').includes('..')) throw new Error('Material inválido.');
  if (session().demo) {
    const file=await fileStore('readonly',s=>s.get(path));
    if (!file) throw new Error('Arquivo não encontrado.');
    return URL.createObjectURL(file);
  }
  const {signedURL}=await online('/storage/v1/object/sign/atlas-materials/'+path,{method:'POST',body:{expiresIn:300}});
  return (await configuration()).url+'/storage/v1'+signedURL;
}
