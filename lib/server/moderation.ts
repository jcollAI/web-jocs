'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { isLocale, pagePath, type Locale } from '@/lib/i18n';
import { currentUser } from './auth';
import { playerQueries } from './db';

const reportAction = z.object({id:z.uuid(), action:z.enum(['reviewed','dismissed'])});
export async function moderateReport(locale:Locale, form:FormData){
  if(!isLocale(locale))return;
  const identity=await currentUser();
  if(!identity)return;
  const input=reportAction.safeParse({id:form.get('id'),action:form.get('action')});
  if(!input.success)return;
  try{
    const [rows]=await playerQueries(identity.id,(sql)=>[sql`select public.moderate_feedback(${input.data.id},${input.data.action}) as changed`]);
    if(rows[0]?.changed)revalidatePath(pagePath(locale,'admin'));
  }catch{ /* The database independently checks membership and action. */ }
}
