import { randomBytes } from 'node:crypto';
import { devices, expect, test, type APIRequestContext } from '@playwright/test';
import { neon } from '@neondatabase/serverless';
import { rankedPlayGameIds, type RankedPlayView } from '../../lib/games/ranked-play';

const enabled=process.env.KIVORRA_CONNECTED_E2E==='true'&&
  process.env.KIVORRA_NEON_TEST_FIXTURES==='I-OWN-A-DISPOSABLE-NEON-BRANCH';
const base=process.env.PLAYWRIGHT_BASE_URL??'http://localhost:3000';
const headers={Origin:base};
const post=(request:APIRequestContext,data:unknown)=>request.post('/api/ranked-play',{headers,data});
const address=()=> 'kivorra-fixture-all-ranked-'+randomBytes(8).toString('hex')+'@example.invalid';
const signed=async(request:APIRequestContext,email:string)=>{
  const signup=await request.post('/api/auth/sign-up/email',{headers,
    data:{email,password:'Disposable!'+randomBytes(10).toString('hex'),name:'Ranked preview test',callbackURL:base+'/en/account'}});
  expect(signup.status()).toBe(200);
};

test('all 19 game engines open private server rounds, with revision and actor validation @connected',async({browser})=>{
  test.skip(!enabled,'Needs an explicitly disposable Neon branch');
  test.setTimeout(180000);
  const a=await browser.newContext(),b=await browser.newContext();
  const email=address(), other=address(), sql=neon(process.env.DATABASE_URL!);
  try{
    await signed(a.request,email);
    await signed(b.request,other);
    for(let i=0;i<rankedPlayGameIds.length;i+=3)await Promise.all(rankedPlayGameIds.slice(i,i+3).map(async game=>{
      const response=await post(a.request,{action:'start',game,locale:'en'});
      expect(response.status(),game).toBe(200);
      const data=await response.json();
      const v=data.view as RankedPlayView;
      expect(v.state,game).toBe('playing');
      expect(v.board?.prompt,game).toBeTruthy();
      expect(Object.keys(v).sort()).toEqual(['board','day','metric','revision','run','state']);
    }));
    const first=await (await post(a.request,{action:'start',game:'hangman',locale:'en'})).json();
    const forged={action:'move',game:'hangman',locale:'en',run:first.view.run,revision:0,value:'bad-move'};
    expect((await post(a.request,{...forged,score:999999})).status()).toBe(400);
    expect((await post(b.request,forged)).status()).toBe(404);
    expect((await post(a.request,{...forged,revision:1598})).status()).toBe(409);
    expect((await post(a.request,forged)).status()).toBe(422);
  }finally{await a.close();await b.close();await sql`delete from neon_auth."user" where email in (${email},${other})`;}
});

test('320px ranked Snake completes through the real hosted-style round path and publishes a pseudonym @connected',async({browser})=>{
  test.skip(!enabled,'Needs an explicitly disposable Neon branch');
  test.setTimeout(120000);
  const context=await browser.newContext({...devices['iPhone 13'],viewport:{width:320,height:680}});
  const email=address(), sql=neon(process.env.DATABASE_URL!);
  try{
    await signed(context.request,email);
    const [{alias}]=await sql`select public.player_public_alias(id) as alias from neon_auth."user" where email=${email}`;
    const page=await context.newPage();
    await page.goto('/en/games/snake');
    const board=page.getByRole('region',{name:'Game leaderboard'});
    await expect(page.getByText('Your verified score counts automatically',{exact:false})).toBeVisible();
    await page.getByRole('button',{name:'Start game',exact:true}).tap();
    await expect(page.getByLabel('Snake board')).toBeVisible();
    await expect(page.getByText('Added to the world ranking')).toBeVisible();
    const result=board.getByRole('listitem').filter({hasText:alias});
    await expect(result).toContainText('Games played');
    await expect(result).not.toContainText(email);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const exported=await context.request.get('/api/account/export');
    expect((await exported.json()).rankedNormal[0]).toMatchObject({game_id:'snake'});
    await page.getByText('Participation leaderboard',{exact:true}).click();
    await expect(page.getByRole('listitem').filter({hasText:alias}).filter({hasText:'Recorded games'})).toBeVisible();
  }finally{await context.close();await sql`delete from neon_auth."user" where email=${email}`;}
});
