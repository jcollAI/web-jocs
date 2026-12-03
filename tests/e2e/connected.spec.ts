import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { neon } from '@neondatabase/serverless';

const enabled=process.env.KIVORRA_CONNECTED_E2E==='true'&&
  process.env.KIVORRA_NEON_TEST_FIXTURES==='I-OWN-A-DISPOSABLE-NEON-BRANCH';
const app=process.env.PLAYWRIGHT_BASE_URL??'http://localhost:3000';
test.describe.configure({timeout:120000});
const password='Disposable!'+randomBytes(8).toString('hex');
const credentials=(prefix:string)=>'kivorra-fixture-'+prefix+'-'+randomBytes(5).toString('hex')+'@example.invalid';

function service(){
  if(!enabled||!process.env.DATABASE_URL)throw new Error('Tests require an explicitly configured disposable Neon branch');
  return neon(process.env.DATABASE_URL);
}
async function registeredFixture(email:string){
  const sql=service();
  const [user]=await sql`select id,"emailVerified" from neon_auth."user" where email=${email}`;
  expect(user?.id,'Registration must create a Neon Auth identity').toBeTruthy();
  expect(user.emailVerified).toBe(false);
  return {email,id:user.id as string};
}
async function createFixture(prefix:string){
  const email=credentials(prefix);
  const response=await fetch(app+'/api/auth/sign-up/email',{method:'POST',signal:AbortSignal.timeout(30000),
    headers:{Origin:app,'Content-Type':'application/json'},body:JSON.stringify({name:'Kivorra fixture',email,password,callbackURL:app+'/en/account'})});
  expect(response.ok, 'Managed Neon signup returned '+response.status).toBe(true);
  return registeredFixture(email);
}
async function removeFixture(id:string){
  const sql=service();
  await sql`delete from neon_auth."user" where id=${id} and email like 'kivorra-fixture-%@example.invalid'`;
}
async function signIn(page:Page,email:string,pass:string) {
  await page.goto('/en/account');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(pass);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible({timeout:30000});
}

test('registration, email sign-in, guest import, private progress and verified results @connected',async({page,browser})=>{
  test.skip(!enabled,'Requires an explicitly designated disposable Neon branch.');
  const email=credentials('browser');
  const db=service();
  const username='pilot_'+randomBytes(4).toString('hex');
  let user:string|undefined;
  try{
    await page.goto('/en');
    await page.getByRole('button',{name:'Add to favorites · Lexicon Five'}).click();
    await page.getByRole('link',{name:'Account',exact:true}).click();
    await page.getByRole('link',{name:'Create account',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Create account',exact:true})).toBeVisible();
    await expect(page.getByText('Your game counts, session time and verified scores appear automatically',{exact:false})).toBeVisible();
    await page.getByLabel('Email',{exact:true}).fill(email);
    await page.getByLabel('Password',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Create account',exact:true}).click();
    await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible({timeout:30000});
    user=(await registeredFixture(email)).id;
    const second=await browser.newPage();
    try{await signIn(second,email,password);}finally{await second.close();}
  await page.getByLabel('Username',{exact:true}).fill(username);
  await expect(page.getByLabel('Show my username',{exact:false})).toHaveCount(0);
  const alias=await page.getByText(/^Player-[0-9a-f]{20}$/).textContent();
  expect(alias).toBeTruthy();
  await page.getByRole('button',{name:'Save profile'}).click();
  await expect(page.getByRole('status').filter({hasText:'Profile saved.'})).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Copy local progress'}).click();
  await expect(page.getByText('Local progress copied to your account.')).toBeVisible();
  expect((await page.request.get('/en/admin')).status()).toBe(404);
  const unauthorized=await page.request.post('/api/competition',{headers:{Origin:app},data:{action:'start',challenge:'world',score:999999}});
  expect(unauthorized.status()).toBe(400);
  await page.goto('/en/rankings?challenge=world');
  await expect(page.getByText('Your verified score counts automatically',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  const panel=page.locator('.exercise');
  for(let round=0;round<5;round++){
    await expect(panel.locator('.counter')).toContainText(String(round+1)+' / 5');
    await panel.locator('.option').first().click();
    await panel.getByRole('button',{name:round===4?'See results':'Next round'}).click();
  }
  await expect(page.getByText('Added to the world ranking')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region',{name:'Your world ranking'}).getByText(alias!,{exact:true})).toBeVisible();
  await expect(page.getByText(username,{exact:true})).toHaveCount(0);
  await page.goto('/en/account');
  const publicNickname='Fan_'+randomBytes(4).toString('hex');
  await page.getByLabel('Public nickname',{exact:true}).fill(publicNickname);
  await page.getByRole('button',{name:'Save public nickname'}).click();
  await expect(page.getByText('Public nickname saved.',{exact:true})).toBeVisible({timeout:30000});
  const guest=await browser.newPage();
  try{
    await guest.goto(app+'/en/rankings?challenge=world');
    await expect(guest.getByRole('listitem').getByText(publicNickname,{exact:true})).toBeVisible({timeout:30000});
    await expect(guest.getByText(username,{exact:true})).toHaveCount(0);
    await expect(guest.getByText(email,{exact:true})).toHaveCount(0);
  }finally{await guest.close();}
  const promise=page.waitForEvent('download');
  await page.getByRole('link',{name:'Export account data'}).click();
  const file=await promise;
  const exported=JSON.parse(await readFile((await file.path())!,'utf8'));
  expect(exported.favorites).toContainEqual({game:'daily-word'});
  expect(exported.rankedNormal).toHaveLength(1);
  expect(exported.rankingAlias).toBe(publicNickname);
  expect(exported.publicNickname).toBe(publicNickname);
  await page.getByRole('button',{name:'Use generated alias'}).click();
  await expect(page.getByText('Generated alias restored.',{exact:true})).toBeVisible({timeout:30000});
  await expect(page.getByText(alias!,{exact:true})).toBeVisible();
  await expect(page.getByLabel('Public nickname',{exact:true})).toHaveValue('');
  }finally{
    if(user)await removeFixture(user);
    else await db`delete from neon_auth."user" where email=${email}`;
  }

});

test('moderation is role-protected and records a decision @connected',async({page,browser})=>{
  test.skip(!enabled,'Requires an explicitly designated disposable Neon branch.');
  const db=service();
  const user=await createFixture('moderation');
  try{
    await db`insert into public.admin_members(user_id) values (${user.id})`;
    const guest=await browser.newPage();
    const message='Fixture report '+randomBytes(9).toString('hex');
    const logged=await guest.request.get(app+'/en/admin');
    expect(logged.status()).toBe(404);
    await guest.goto(app+'/en/contact?game=flag-master');
    await guest.getByLabel('What did you notice?').fill(message);
    await guest.getByRole('button',{name:'Send feedback'}).click();
    await expect(guest.getByRole('status')).toHaveText('Your feedback was saved.');
    await guest.close();
    await signIn(page,user.email,password);
    await page.goto('/en/admin');
    const article=page.locator('article').filter({hasText:message});
    await article.getByRole('button',{name:'Mark reviewed'}).click();
    await expect(article).toHaveCount(0);
    const [saved]=await db`select id,state from public.feedback_reports where body=${message}`;
    expect(saved?.state).toBe('reviewed');
    const [audit]=await db`select action from public.admin_audit_logs where report_id=${saved.id}`;
    expect(audit?.action).toBe('reviewed');
    await db`delete from public.feedback_reports where id=${saved.id}`;
  }finally{
    await removeFixture(user.id);
  }
});

test('two signed-in players can join a private duel and read only their room @connected',async({page,browser})=>{
  test.skip(!enabled,'Requires an explicitly designated disposable Neon branch.');
  const actors=[];
  for(const prefix of ['host','guest','spectator'])actors.push(await createFixture(prefix));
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
    for(const actor of actors)await removeFixture(actor.id);
  }
});

test('practice progress syncs between browsers, stays private and retries a failed save @connected',async({page,browser})=>{
  test.skip(!enabled,'Requires an explicitly designated disposable Neon branch.');
  const db=service();
  const accounts=[];
  for(const prefix of ['progress-owner','progress-other']){
    accounts.push(await createFixture(prefix));
  }
  const fresh=await browser.newPage({baseURL:app});
  const other=await browser.newPage({baseURL:app});
  try{
    await signIn(page,accounts[0].email,password);
    await page.goto('/en/profile');
    await expect(page.getByText('Practice progress is saved to your account.')).toBeVisible();
    await page.goto('/en/games/flag-master?mode=daily');
    const favorite=page.getByRole('button',{name:'Add to favorites · Flag Sprint'});
    const next=page.getByRole('button',{name:'Next round',exact:true});
    const endpoint=(response:import('@playwright/test').Response, action:string)=>response.url().endsWith('/api/account/progress')&&
      response.request().method()==='POST'&&response.request().postDataJSON().action===action;
    await page.route('**/api/account/progress',async route=>{
      const req=route.request();
      if(req.method()==='POST'&&req.postDataJSON().action==='favorite'){
        await route.fulfill({status:503,json:{error:'unavailable'}});
        await page.unroute('**/api/account/progress');
      }else await route.continue();
    });
    const retry=page.waitForResponse((response)=>endpoint(response,'favorite')&&response.ok());
    await favorite.click();
    await retry;
    await page.getByRole('button',{name:'Start game',exact:true}).click();
    for(let i=0;i<5;i++){
      await page.locator('.game-stage .option').first().click();
      if(i<4)await next.click();
    }
    const saved=page.waitForResponse((response)=>endpoint(response,'result')&&response.ok());
    await page.getByRole('button',{name:'See results',exact:true}).click();
    await saved;
    await expect(page.getByRole('heading',{name:'Run complete'})).toBeVisible();

    await signIn(fresh,accounts[0].email,password);
    await fresh.goto('/en/profile');
    await expect(fresh.getByText('Practice progress is saved to your account.')).toBeVisible();
    await expect(fresh.locator('.stat').filter({hasText:'Runs completed'}).locator('strong')).toHaveText('1');
    await expect(fresh.locator('.stat').filter({hasText:'Daily streak'}).locator('strong')).toHaveText('1');
    await expect(fresh.getByRole('heading',{name:'Personal bests'})).toBeVisible();
    await expect(fresh.locator('.record-list').first().getByRole('link',{name:/Flag Sprint/})).toBeVisible();
    await fresh.goto('/en/favorites');
    await expect(fresh.getByRole('button',{name:'Remove from favorites · Flag Sprint'})).toBeVisible();
    const removed=fresh.waitForResponse((response)=>endpoint(response,'favorite')&&response.ok());
    await fresh.getByRole('button',{name:'Remove from favorites · Flag Sprint'}).click();
    await removed;
    await page.goto('/en/favorites');
    await expect(page.getByText('Your favorites are empty')).toBeVisible();
    await expect.poll(async()=> (await (await page.request.get('/api/account/progress')).json()).progress.favorites).toEqual([]);

    await signIn(other,accounts[1].email,password);
    const second=await other.request.get('/api/account/progress');
    expect(second.ok()).toBe(true);
    expect(await second.json()).toMatchObject({account:accounts[1].id,progress:{favorites:[],results:[],visited:[]}});
    const wrongOwner=await other.request.post('/api/account/progress',{headers:{Origin:app},data:{
      account:accounts[0].id,action:'favorite',game:'flag-master',saved:true,
    }});
    expect(wrongOwner.status()).toBe(409);
    const rankings=await db`select id from public.ranked_runs where user_id=${accounts[0].id}`;
    expect(rankings).toEqual([]);
    await fresh.goto('/en/account');
    await fresh.getByRole('button',{name:'Sign out',exact:true}).click();
    await expect(fresh.getByRole('button',{name:'Sign in',exact:true})).toBeVisible();
    expect((await fresh.request.get('/api/account/progress')).status()).toBe(401);
    await fresh.goto('/en/profile');
    await expect(fresh.locator('.stat').filter({hasText:'Runs completed'}).locator('strong')).toHaveText('0');
    await expect(fresh.locator('.record-list')).toHaveCount(0);
  }finally{
    await fresh.close();
    await other.close();
    for(const {id} of accounts)await removeFixture(id);
  }
});
