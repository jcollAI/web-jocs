import { neon } from '@neondatabase/serverless';
import { createHash } from 'node:crypto';
import { readdir,readFile } from 'node:fs/promises';

function splitSql(input) {
  const cleaned=input.replace(/^\s*begin\s*;/i,'').replace(/\bcommit\s*;\s*$/i,'');
  const chunks=[];
  let start=0,quote='',depth=0,line=false;
  for(let i=0;i<cleaned.length;i++){
    const ch=cleaned[i];const pair=cleaned.slice(i,i+2);
    if(line){if(ch==='\n')line=false;continue;}
    if(depth){if(pair==='/*'){depth++;i++;}else if(pair==='*/'){depth--;i++;}continue;}
    if(quote){
      if(quote.startsWith('$')){
        if(cleaned.startsWith(quote,i)){i+=quote.length-1;quote='';}
      }else if(ch===quote){
        if(cleaned[i+1]===quote)i++;else quote='';
      }
      continue;
    }
    if(pair==='--'){line=true;i++;continue;}
    if(pair==='/*'){depth++;i++;continue;}
    if(ch==="'"||ch==='"'){quote=ch;continue;}
    if(ch==='$'){
      const dollar=/^\$(?:[a-zA-Z_]\w*)?\$/.exec(cleaned.slice(i))?.[0];
      if(dollar){quote=dollar;i+=dollar.length-1;continue;}
    }
    if(ch===';'){const part=cleaned.slice(start,i).trim();if(part)chunks.push(part);start=i+1;}
  }
  if(quote||depth)throw new Error('Unterminated SQL quote or comment');
  const rest=cleaned.slice(start).trim();
  if(rest)chunks.push(rest);
  return chunks.filter((statement)=>statement.replace(/(^|\n)\s*--[^\n]*/g,'').trim());
}

if(!process.argv.includes('--apply')||!process.env.DATABASE_URL){
  throw new Error('Run with a dedicated Neon DATABASE_URL and explicit --apply.');
}
const sql=neon(process.env.DATABASE_URL);
const directory=new URL('../db/migrations/',import.meta.url);
await sql`create table if not exists public.kivorra_schema_migrations
  (name text primary key, digest text not null, applied_at timestamptz not null default now())`;
await sql`revoke all on public.kivorra_schema_migrations from public`;
const applied=new Map((await sql`select name,digest from public.kivorra_schema_migrations`).map(({name,digest})=>[name,digest]));
for(const name of (await readdir(directory)).filter((file)=>/^\d{4}_[\w-]+\.sql$/.test(file)).sort()){
  const body=await readFile(new URL(name,directory),'utf8');
  const digest=createHash('sha256').update(body).digest('hex');
  if(applied.has(name)){
    if(applied.get(name)!==digest)throw new Error('Migration changed after application: '+name);
    console.log('Already applied:',name);continue;
  }
  try{
    await sql.transaction([
      sql`select pg_advisory_xact_lock(105988451)`,
      ...splitSql(body).map((statement)=>sql.query(statement)),
      sql`insert into public.kivorra_schema_migrations(name,digest) values (${name},${digest})`,
    ]);
    console.log('Applied:',name);
  }catch(error){
    console.error(name,error.code,error.message.split('\n')[0]);
    process.exitCode=1;break;
  }
}
