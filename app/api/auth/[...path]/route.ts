import { neonAuth } from '@/lib/server/auth';
import type { NextRequest } from 'next/server';

type Context={params:Promise<{path:string[]}>};
const handle=(verb:'GET'|'POST'|'PUT'|'PATCH'|'DELETE')=>(request:NextRequest,context:Context)=>{
  const auth=neonAuth();
  if(!auth)return Response.json({error:'unavailable'},{status:503,headers:{'Cache-Control':'private, no-store'}});
  return auth.handler()[verb](request,context);
};
export const GET=handle('GET');
export const POST=handle('POST');
export const PUT=handle('PUT');
export const PATCH=handle('PATCH');
export const DELETE=handle('DELETE');
