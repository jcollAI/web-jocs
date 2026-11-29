import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const enabled=process.env.KIVORRA_CONNECTED_E2E==='true';
const mail=process.env.KIVORRA_MAILPIT_URL??'http://localhost:5444';
const app=process.env.PLAYWRIGHT_BASE_URL??'http://localhost:3000';
const password='Disposable!'+randomBytes(8).toString('hex');
const credentials=(prefix:string)=>prefix+'-'+randomBytes(5).toString('hex')+'@kivorra.test';

function service(){
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{auth:{autoRefreshToken:false,persistSession:false}});
}
async function emailUrl(address:string, keyword:string) {
  let id='';
  await expect.poll(async()=>{
    const result=await fetch(mail+'/api/v1/messages').then((response)=>response.json()) as {messages?: {ID:string;Subject:string;To:{Address:string}[]}[]};
    id=result.messages?.find((item)=>item.Subject.toLowerCase().includes(keyword)&&item.To.some((entry)=>entry.Address===address))?.ID??'';
    return Boolean(id);
  },{timeout:10000}).toBe(true);
  const item=await fetch(mail+'/api/v1/message/'+id).then((response)=>response.json()) as { HTML:string; Text:string };
  const link=item.HTML.match(/href="([^"]+\/verify\?[^"]+)"/)?.[1]?.replaceAll('&amp;','&')??
    item.Text.match(/https?:\/\/[^\s>]+\/verify\?[^\s>]+/)?.[0];
  if(!link)throw new Error('The local auth message did not contain a verification URL.');
  return link;
}
async function signIn(page:Page,email:string,pass:string) {
  await page.goto('/en/account');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(pass);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
}

test('email registration, recovery, import, verified scores, export and deletion @connected',async({page})=>{
  test.skip(!enabled,'Requires a disposable local Supabase and Mailpit.');
  test.setTimeout(60000);
  const email=credentials('browser');
  const username='pilot_'+randomBytes(4).toString('hex');
  await page.goto('/en');
  await page.getByRole('button',{name:'Add to favorites · Lexicon Five'}).click();
  await page.getByRole('link',{name:'Account',exact:true}).click();
  await page.getByRole('link',{name:'Create account',exact:true}).click();
  await expect(page).toHaveURL(/mode=signup/);
  await expect(page.getByRole('heading',{name:'Create account',exact:true})).toBeVisible();
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('confirmation link');
  await page.goto(await emailUrl(email,'confirm'));
  await expect(page.getByRole('button',{name:'Sign out'})).toBeVisible();
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Forgot password?'}).click();
  await expect(page).toHaveURL(/mode=forgot/);
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByRole('button',{name:'Send recovery email'}).click();
  await expect(page.getByRole('status')).toContainText('recovery link');
  await page.goto(await emailUrl(email,'reset'));
  const changed=password+'9';
  await page.getByLabel('New password',{exact:true}).fill(changed);
  await page.getByRole('button',{name:'Save new password'}).click();
  await expect(page.getByRole('button',{name:'Sign out'})).toBeVisible();
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
  await signIn(page,email,changed);
  await page.getByLabel('Username',{exact:true}).fill(username);
  await page.getByLabel('Show my username',{exact:false}).check();
  await page.getByRole('button',{name:'Save profile'}).click();
  await expect(page.getByRole('status').filter({hasText:'Profile saved.'})).toBeVisible();
  await page.getByRole('button',{name:'Copy local progress'}).click();
  await expect(page.getByText('Local progress copied to your account.')).toBeVisible();
  expect((await page.request.get('/en/admin')).status()).toBe(404);
  const unauthorized=await page.request.post('/api/competition',{headers:{Origin:app},data:{action:'start',challenge:'world',score:999999}});
  expect(unauthorized.status()).toBe(400);
  await page.goto('/en/rankings');
  const started=page.waitForResponse((response)=>response.url().endsWith('/api/competition')&&response.request().method()==='POST');
  await page.getByRole('button',{name:'Start ranked run'}).click();
  const data=await (await started).json();
  expect(data.view.round).toBe(0);
  expect(Object.keys(data.view.question).sort()).toEqual(['choices','prompt']);
  const panel=page.locator('.exercise');
  for(let round=0;round<5;round++){
    await expect(panel.locator('.counter')).toContainText(String(round+1)+'/5');
    await page.waitForTimeout(400);
    await panel.locator('.option').first().click();
  }
  await expect(page.getByText(/Verified score · \d+ \/ 500/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(username,{exact:true})).toBeVisible();
  await page.goto('/en/account');
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'Export account data'}).click();
  const file=await promise;
  const exported=JSON.parse(await readFile((await file.path())!,'utf8'));
  expect(exported.favorites).toContainEqual({game:'daily-word'});
  expect(exported.ranked).toHaveLength(1);
  await page.getByText('Delete account',{exact:true}).click();
  await page.getByLabel('Current password',{exact:true}).fill(changed);
  await page.getByLabel('Confirm permanent deletion').check();
  await page.getByRole('button',{name:'Delete my account'}).click();
  await expect(page.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
});

test('moderation is role-protected and records a decision @connected',async({page,browser})=>{
  test.skip(!enabled,'Requires a disposable local Supabase and Mailpit.');
  const db=service();
  const admin=credentials('moderation');
  const result=await db.auth.admin.createUser({email:admin,password,email_confirm:true});
  expect(result.error?.message).toBeUndefined();
  const user=result.data.user!;
  try{
    const role=await db.from('admin_members').insert({user_id:user.id});
    expect(role.error?.message).toBeUndefined();
    const guest=await browser.newPage();
    const message='Fixture report '+randomBytes(9).toString('hex');
    const logged=await guest.request.get(app+'/en/admin');
    expect(logged.status()).toBe(404);
    await guest.goto(app+'/en/contact?game=flag-master');
    await guest.getByLabel('What did you notice?').fill(message);
    await guest.getByRole('button',{name:'Send feedback'}).click();
    await expect(guest.getByRole('status')).toHaveText('Your feedback was saved.');
    await guest.close();
    await signIn(page,admin,password);
    await page.goto('/en/admin');
    const article=page.locator('article').filter({hasText:message});
    await article.getByRole('button',{name:'Mark reviewed'}).click();
    await expect(article).toHaveCount(0);
    const saved=await db.from('feedback_reports').select('id,state').eq('body',message).single();
    expect(saved.data?.state).toBe('reviewed');
    const audit=await db.from('admin_audit_logs').select('action').eq('report_id',saved.data!.id).single();
    expect(audit.data?.action).toBe('reviewed');
  }finally{
    await db.auth.admin.deleteUser(user.id);
  }
});

test('two signed-in players can join a private duel and read only their room @connected',async({page,browser})=>{
  test.skip(!enabled,'Requires a disposable local Supabase and Mailpit.');
  const db=service();
  const actors=[];
  for(const prefix of ['host','guest','spectator']){
    const email=credentials(prefix);
    const {data,error}=await db.auth.admin.createUser({email,password,email_confirm:true});
    expect(error?.message).toBeUndefined();
    actors.push({email,id:data.user!.id});
  }
  const opponent=await browser.newPage({baseURL:app});
  const other=await browser.newPage({baseURL:app});
  try{
    await signIn(page,actors[0].email,password);
    await page.goto('/en/duels');
    await page.getByRole('button',{name:'Create invite'}).click();
    const room=page.locator('code');
    await expect(room).toHaveText(/^[A-F0-9]{16}$/);
    const code=(await room.textContent())!;
    await signIn(other,actors[2].email,password);
    const blocked=await other.request.post('/api/duels',{headers:{Origin:app},data:{action:'view',code}});
    expect(blocked.status()).toBe(404);
    await signIn(opponent,actors[1].email,password);
    await opponent.goto('/en/duels?code='+code);
    await expect(opponent.getByLabel('Room code')).toHaveValue(code);
    await opponent.getByRole('button',{name:'Join room'}).click();
    await expect(opponent.getByText('Two players joined',{exact:false})).toBeVisible();
    await page.getByRole('button',{name:'Refresh scores'}).click();
    await expect(page.getByText('Two players joined',{exact:false})).toBeVisible();
    const full=await other.request.post('/api/duels',{headers:{Origin:app},data:{action:'join',code}});
    expect(full.status()).toBe(404);
  }finally{
    await Promise.all([opponent.close(),other.close()]);
    for(const actor of actors)await db.auth.admin.deleteUser(actor.id);
  }
});
