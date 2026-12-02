import 'server-only';
import { neon, type NeonQueryFunction, type NeonQueryPromise } from '@neondatabase/serverless';

export const databaseConfigured=()=>Boolean(process.env.DATABASE_URL);
let connection:NeonQueryFunction<false,false>|undefined;
export function db(){
  if(!process.env.DATABASE_URL)return null;
  return connection??=neon(process.env.DATABASE_URL);
}
export const privilegedConfigured=()=>databaseConfigured()&&Boolean(process.env.COMPETITION_SECRET);

/** Set role and scoped actor for this transaction only, never on a pooled session. */
export async function playerQueries(userId:string,queries:(sql:NeonQueryFunction<false,false>)=>NeonQueryPromise<false,false>[]) {
  const sql=db();
  if(!sql)throw new Error('Database is unavailable');
  const results=await sql.transaction([
    sql`set local role kivorra_player`,
    sql`select set_config('kivorra.actor_id',${userId},true)`,
    ...queries(sql),
  ]);
  return results.slice(2);
}
