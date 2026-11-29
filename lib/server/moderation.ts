'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { isLocale, pagePath, type Locale } from '@/lib/i18n';
import { currentUser } from './supabase';

const reportAction = z.object({id:z.uuid(), action:z.enum(['reviewed','dismissed'])});
export async function moderateReport(locale:Locale, form:FormData){
  if(!isLocale(locale))return;
  const identity=await currentUser();
  if(!identity)return;
  const input=reportAction.safeParse({id:form.get('id'),action:form.get('action')});
  if(!input.success)return;
  const {data,error}=await identity.client.rpc('moderate_feedback',{p_report:input.data.id,p_action:input.data.action});
  if(data&&!error)revalidatePath(pagePath(locale,'admin'));
}
