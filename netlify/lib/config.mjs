export function publicConfig(env = process.env) {
  const key = env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '';
  let valid = key.startsWith('sb_publishable_');
  if (!valid) {
    try { valid = JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon'; } catch {}
  }
  let url;
  try { url = new URL(env.SUPABASE_URL); } catch { return null; }
  if (!valid || url.protocol !== 'https:' || url.username || url.password) return null;
  return {url:url.origin,key};
}
export function reply(status, body) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
