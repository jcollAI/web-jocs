import { randomBytes } from 'node:crypto';
import { expect,test } from '@playwright/test';
import { neon } from '@neondatabase/serverless';

const enabled=process.env.KIVORRA_CONNECTED_E2E==='true'
  &&process.env.KIVORRA_NEON_TEST_FIXTURES==='I-OWN-A-DISPOSABLE-NEON-BRANCH';
const base=process.env.PLAYWRIGHT_BASE_URL??'http://localhost:3000';

test('a normal arcade finish registers participation without a profile or opt-in @connected',async({page})=>{
  test.skip(!enabled,'Needs an explicitly disposable Neon branch');
  test.setTimeout(80000);
  const sql=neon(process.env.DATABASE_URL!);
  const email='kivorra-fixture-activity-'+randomBytes(5).toString('hex')+'@example.invalid';
  const password='Disposable!'+randomBytes(12).toString('hex');
  try {
    const headers={Origin:base,'Content-Type':'application/json'};
    const signup=await fetch(base+'/api/auth/sign-up/email',{method:'POST',headers,
      body:JSON.stringify({name:'Kivorra fixture',email,password,callbackURL:base+'/en/account'})});
    expect(signup.status).toBe(200);
    const [user]=await sql`select id,"emailVerified" from neon_auth."user" where email=${email}`;
    expect(user?.emailVerified).toBe(false);
    const [identity]=await sql`select public.player_public_alias(${user.id}::uuid) as alias`;
    const signed=await page.request.post('/api/auth/sign-in/email',{headers,
      data:{email,password,callbackURL:base+'/en/account'}});
    expect(signed.status()).toBe(200);
    await page.goto('/en/games/snake');
    const req=(action:string)=>page.waitForResponse(r=>r.url().endsWith('/api/game-activity')&&
      r.request().method()==='POST'&&r.request().postDataJSON().action===action);
    const started=req('start');
    const finished=req('finish');
    await page.getByRole('button',{name:'Start game'}).click();
    expect((await started).status()).toBe(200);
    await expect(page.getByRole('heading',{name:'Run complete'})).toBeVisible();
    expect((await finished).status()).toBe(200);
    await page.getByText('Participation leaderboard',{exact:true}).click();
    const row=page.getByRole('listitem').filter({hasText:identity.alias});
    await expect(row).toContainText('Recorded games');
    const response=await fetch(base+'/api/game-activity?game=snake');
    const activity=await response.json();
    const publicRow=activity.rankings.find((r:{username:string})=>r.username===identity.alias);
    expect(publicRow).toMatchObject({gamesPlayed:1,username:identity.alias});
    expect(publicRow.durationMs).toBeGreaterThan(250);
    expect(Object.keys(publicRow).sort()).toEqual(['durationMs','gamesPlayed','place','username']);
    expect(JSON.stringify(activity)).not.toContain(email);
  }finally{await sql`delete from neon_auth."user" where email=${email}`;}
});
