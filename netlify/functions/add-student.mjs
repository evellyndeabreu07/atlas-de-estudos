import {publicConfig, reply} from '../lib/config.mjs';

export default async function handler(req) {
  if (req.method !== 'POST') return reply(405,{error:'Método inválido.'});
  const config=publicConfig(), serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !serviceKey) return reply(503,{error:'Configure o acesso ao banco de dados na Netlify.'});
  const authorization=req.headers.get('authorization') || '';
  if (!/^Bearer \S+$/.test(authorization)) return reply(401,{error:'Entre novamente.'});
  try {
    const userHeaders={apikey:config.key,authorization};
    const userRes=await fetch(config.url+'/auth/v1/user',{headers:userHeaders});
    if (!userRes.ok) return reply(401,{error:'Entre novamente.'});
    const {id}=await userRes.json();
    const profileRes=await fetch(config.url+'/rest/v1/atlas_profiles?id=eq.'+encodeURIComponent(id)+'&select=role',{headers:userHeaders});
    if (!profileRes.ok) return reply(503,{error:'Falha ao consultar a turma.'});
    if ((await profileRes.json())[0]?.role!=='teacher') return reply(403,{error:'Apenas professores podem cadastrar alunos.'});
    let input;
    try { input=await req.json(); } catch { return reply(400,{error:'Dados inválidos.'}); }
    const {name,email,password}=input || {};
    if (typeof name!=='string' || !name.trim() || name.trim().length>120 || typeof email!=='string' || email.length>254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password!=='string' || password.length<8 || password.length>128) {
      return reply(400,{error:'Informe nome, e-mail e senha de 8 a 128 caracteres.'});
    }
    const headers={'Content-Type':'application/json',apikey:serviceKey};
    if (!serviceKey.startsWith('sb_secret_')) headers.Authorization='Bearer '+serviceKey;
    const created=await fetch(config.url+'/auth/v1/admin/users',{
      method:'POST',headers,body:JSON.stringify({
        email:email.trim().toLowerCase(),password,email_confirm:true,
        app_metadata:{atlas_role:'student',atlas_teacher:id,atlas_name:name.trim()}
      })
    });
    if (!created.ok) {
      if ([409,422].includes(created.status)) return reply(409,{error:'Confira se o e-mail já está cadastrado e se a senha atende às regras do projeto.'});
      return reply(502,{error:'O Supabase não conseguiu cadastrar a conta. Confira a configuração do projeto.'});
    }
    const user=await created.json();
    return reply(201,{id:user.id,name:name.trim(),email:user.email,role:'student',teacher_id:id});
  } catch {return reply(503,{error:'Serviço indisponível. Tente novamente.'});}
}
