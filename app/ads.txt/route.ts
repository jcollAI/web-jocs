import { verifiedPublisher } from '@/lib/server/adsense';

export function GET(){
  const publisher=verifiedPublisher();
  if(!publisher)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
  return new Response('google.com, '+publisher.slice(3)+', DIRECT, f08c47fec0942fa0\n',{
    headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=300'},
  });
}
