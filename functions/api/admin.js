function json(data, status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}
const emailFor=u=>`${String(u).toLowerCase()}@staff.attendance.invalid`;
async function sb(env,path,opts={}){const r=await fetch(env.SUPABASE_URL+path,{...opts,headers:{apikey:env.SUPABASE_SECRET_KEY,Authorization:'Bearer '+env.SUPABASE_SECRET_KEY,'Content-Type':'application/json',...(opts.headers||{})}});const t=await r.text();let d;try{d=t?JSON.parse(t):null}catch{d=t}if(!r.ok)throw new Error(d?.msg||d?.message||d?.error_description||d?.error||`Supabase ${r.status}`);return d}
async function caller(request,env){const token=(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');if(!token)throw new Error('Login ayaa loo baahan yahay');const r=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token}});if(!r.ok)throw new Error('Session-ka ma saxna');const u=await r.json();const p=await sb(env,`/rest/v1/profiles?id=eq.${u.id}&select=role,active`);if(!p?.[0]||p[0].role!=='admin'||!p[0].active)throw new Error('Admin keliya ayaa hawshan samayn kara');return u}
async function adminApi(env,method,path,body){return sb(env,'/auth/v1/admin/'+path,{method,body:body?JSON.stringify(body):undefined})}
async function handle(request,env){
 if(request.method==='GET'){if(new URL(request.url).searchParams.get('status')==='setup'){const a=await sb(env,'/rest/v1/profiles?role=eq.admin&select=id');return json({needsSetup:!a.length})}return json({error:'Not found'},404)}
 const b=await request.json();
 if(b.action==='bootstrap'){
  if(!env.ADMIN_BOOTSTRAP_SECRET||b.bootstrap_secret!==env.ADMIN_BOOTSTRAP_SECRET)return json({error:'Bootstrap secret khaldan'},403);
  const existing=await sb(env,'/rest/v1/profiles?role=eq.admin&select=id');if(existing.length)return json({error:'Admin horay ayuu u jiray'},409);
  const username=String(b.username||'').trim().toLowerCase();if(!/^[a-z0-9._-]{3,30}$/.test(username)||String(b.password||'').length<10)return json({error:'Username ama password ma buuxin shuruudaha'},400);
  const user=await adminApi(env,'POST','users',{email:emailFor(username),password:b.password,email_confirm:true,user_metadata:{username}});
  await sb(env,'/rest/v1/profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id:user.id,username,full_name:b.full_name,role:'admin',active:true})});
  return json({ok:true});
 }
 try{await caller(request,env)}catch(e){return json({error:e.message},401)}
 try{
  if(b.action==='create_user'){
   const username=String(b.username||'').trim().toLowerCase();if(!/^[a-z0-9._-]{3,30}$/.test(username)||String(b.password||'').length<10)return json({error:'Username/password ma buuxin shuruudaha'},400);
   const exists=await sb(env,`/rest/v1/profiles?username=eq.${encodeURIComponent(username)}&select=id`);if(exists.length)return json({error:'Username-kan horay ayaa loo isticmaalay'},409);
   const all=await sb(env,'/rest/v1/profiles?role=eq.employee&select=id');if(all.length>=50)return json({error:'Xadka 50 shaqaale waa la gaaray'},400);
   const u=await adminApi(env,'POST','users',{email:emailFor(username),password:b.password,email_confirm:true,user_metadata:{username}});
   await sb(env,'/rest/v1/profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id:u.id,username,full_name:b.full_name,department:b.department||null,role:'employee',active:true})});return json({ok:true});
  }
  if(b.action==='update_username'){
   const username=String(b.username||'').trim().toLowerCase();if(!/^[a-z0-9._-]{3,30}$/.test(username))return json({error:'Username-ku ha ahaado 3 ilaa 30 xaraf'},400);
   const exists=await sb(env,`/rest/v1/profiles?username=eq.${encodeURIComponent(username)}&id=neq.${encodeURIComponent(b.user_id)}&select=id`);if(exists.length)return json({error:'Username-kan horay ayaa loo isticmaalay'},409);
   const old=await sb(env,`/rest/v1/profiles?id=eq.${encodeURIComponent(b.user_id)}&select=username`);if(!old.length)return json({error:'Shaqaalaha lama helin'},404);
   await adminApi(env,'PUT',`users/${encodeURIComponent(b.user_id)}`,{email:emailFor(username),user_metadata:{username}});
   await sb(env,`/rest/v1/profiles?id=eq.${encodeURIComponent(b.user_id)}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({username})});return json({ok:true});
  }
  if(b.action==='reset_password'){if(String(b.password||'').length<10)return json({error:'Password-ku ha ahaado ugu yaraan 10 xaraf'},400);await adminApi(env,'PUT',`users/${encodeURIComponent(b.user_id)}`,{password:b.password});return json({ok:true})}
  if(b.action==='set_active'){await sb(env,`/rest/v1/profiles?id=eq.${encodeURIComponent(b.user_id)}`,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({active:!!b.active})});return json({ok:true})}
  if(b.action==='delete_user'){await adminApi(env,'DELETE',`users/${encodeURIComponent(b.user_id)}`);return json({ok:true})}
  return json({error:'Action aan la aqoon'},400)
 }catch(e){return json({error:e.message},400)}
}
export async function onRequest(context){return handle(context.request,context.env)}
