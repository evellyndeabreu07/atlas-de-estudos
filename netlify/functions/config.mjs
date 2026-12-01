import {publicConfig, reply} from '../lib/config.mjs';
export default async function handler(req) {
  if (req.method !== 'GET') return reply(405,{error:'Método inválido.'});
  const config = publicConfig();
  return config ? reply(200,config) : reply(503,{error:'Configure as variáveis públicas do Supabase na Netlify.'});
}
