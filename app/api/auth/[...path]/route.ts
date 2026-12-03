import { neonAuth } from '@/lib/server/auth';
import type { NextRequest } from 'next/server';

type Context={params:Promise<{path:string[]}>};
const handle=(verb:'GET'|'POST'|'PUT'|'PATCH'|'DELETE')=>async(request:NextRequest,context:Context)=>{
  const path=(await context.params).path.join('/');
  const allowed=(verb==='GET'&&(path==='get-session'||path==='callback/google'&&process.env.GOOGLE_OAUTH_ENABLED==='true'))||
    (verb==='POST'&&(path==='sign-up/email'||path==='sign-in/email'));
  if(!allowed)return Response.json({error:'not-found'},{status:404,headers:{'Cache-Control':'private, no-store'}});
  const auth=neonAuth();
  if(!auth)return Response.json({error:'unavailable'},{status:503,headers:{'Cache-Control':'private, no-store'}});
  return auth.handler()[verb](request,context);
};
export const GET=handle('GET');
export const POST=handle('POST');
export const PUT=handle('PUT');
export const PATCH=handle('PATCH');
export const DELETE=handle('DELETE');
