import { randomBytes } from 'node:crypto';
import { expect,test,type Page } from '@playwright/test';
import { neon } from '@neondatabase/serverless';

const enabled = process.env.KIVORRA_CONNECTED_E2E === 'true'
  && process.env.KIVORRA_NEON_TEST_FIXTURES === 'I-OWN-A-DISPOSABLE-NEON-BRANCH';
const base = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000';

test('two actual Neon accounts rank private verified rounds per game @connected',async({browser})=>{
  test.skip(!enabled,'Needs an explicitly disposable Neon branch');
  test.setTimeout(180000);
  const sql=neon(process.env.DATABASE_URL!);
  const suffix=randomBytes(5).toString('hex');
  const actors=['north','south'].map((seat)=>({
    email:'kivorra-fixture-'+seat+'-'+suffix+'@example.invalid',
    username:seat+'_'+suffix,
    password:'Disposable!'+randomBytes(12).toString('hex'),
  }));
  const pages=await Promise.all([browser.newPage({baseURL:base,viewport:{width:375,height:820}}),browser.newPage({baseURL:base})]);
  const guest=await browser.newPage({baseURL:base});
  for(const page of [...pages,guest])page.setDefaultTimeout(20000);
  async function profile(page:Page, username:string, visible:boolean){
    await page.goto('/en/account');
    await page.getByLabel('Username',{exact:true}).fill(username);
    await page.getByLabel('Show my username',{exact:false}).setChecked(visible);
    await page.getByRole('button',{name:'Save profile'}).click();
    await expect(page.getByText('Profile saved.',{exact:true})).toBeVisible();
  }
  async function play(page:Page,game:string,correctAnswers:number){
    await page.goto('/en/games/'+game);
    const panel=page.getByRole('region',{name:'Game leaderboard'});
    const response=page.waitForResponse(r=>r.url().endsWith('/api/game-ranking')&&r.request().method()==='POST');
    await panel.getByRole('button',{name:'Start today’s verified round'}).click();
    const started=await response;
    expect(started.status()).toBe(200);
    const {view}=await started.json();
    if(game==='flag-master'){
      const img=panel.getByRole('img',{name:'Mystery flag'});
      await expect(img).toBeVisible();
      await expect.poll(()=>img.evaluate((node:HTMLImageElement)=>node.complete&&node.naturalWidth>0)).toBe(true);
      const path=await img.getAttribute('src');
      expect(path).toBe('/api/game-ranking/visual?run='+view.id+'&round=0');
      expect((await guest.request.get(path!)).status()).toBe(401);
      if(page===pages[0])expect((await pages[1].request.get(path!)).status()).toBe(404);
      const svg=await page.request.get(path!);
      expect(svg.status()).toBe(200);
      expect(await svg.text()).not.toContain('flag-icons-');
    }
    const [stored]=await sql`select questions from public.quiz_ranked_runs where id=${view.id}::uuid`;
    for(let i=0;i<5;i++){
      const expected=stored.questions[i].correct as number;
      const option=i<correctAnswers?expected:(expected+1)%stored.questions[i].choices.length;
      await page.waitForTimeout(375);
      await panel.locator('.option').nth(option).click();
      await panel.getByRole('button',{name:i===4?'See result':'Next ranked question'}).click();
    }
    await expect(panel.getByText(correctAnswers+'/5 correct · '+correctAnswers*100+' pts')).toBeVisible();
  }
  try{
    for(const [i,actor] of actors.entries()){
      const response=await fetch(base+'/api/auth/sign-up/email',{method:'POST',
        headers:{Origin:base,'Content-Type':'application/json'},
        body:JSON.stringify({name:'Kivorra fixture',email:actor.email,password:actor.password,callbackURL:base+'/en/account'}),
      });
      expect(response.status).toBe(200);
      const [registered]=await sql`update neon_auth."user" set "emailVerified"=true where email=${actor.email} returning id`;
      expect(registered?.id).toBeTruthy();
      await pages[i].goto('/en/account');
      await pages[i].getByLabel('Email',{exact:true}).fill(actor.email);
      await pages[i].getByLabel('Password',{exact:true}).fill(actor.password);
      await pages[i].getByRole('button',{name:'Sign in',exact:true}).click();
      await expect(pages[i].getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
      await profile(pages[i],actor.username,true);
    }
    await play(pages[0],'flag-master',5);
    await play(pages[1],'flag-master',2);
    await play(pages[1],'population-battle',4);
    const published=async(game:string)=>(await (await guest.request.get('/api/game-ranking?game='+game)).json()).rankings;
    const flags=await published('flag-master');
    const ourFlags=flags.filter(({username}:{username:string})=>actors.some(a=>a.username===username));
    expect(ourFlags).toMatchObject([
      { username:actors[0].username,gamesPlayed:1,correctAnswers:5,bestScore:500 },
      { username:actors[1].username,gamesPlayed:1,correctAnswers:2,bestScore:200 },
    ]);
    for(const row of ourFlags){
      expect(row.durationMs).toBeGreaterThan(1500);
      expect(Object.keys(row).sort()).toEqual(['bestScore','correctAnswers','durationMs','gamesPlayed','place','username']);
    }
    const people=await published('population-battle');
    expect(people.filter(({username}:{username:string})=>actors.some(a=>a.username===username))).toMatchObject([
      { username:actors[1].username,gamesPlayed:1,correctAnswers:4 },
    ]);
    await profile(pages[0],actors[0].username,false);
    expect((await published('flag-master')).some(({username}:{username:string})=>username===actors[0].username)).toBe(false);
  }finally{
    await Promise.allSettled([...pages,guest].map(page=>page.close()));
    for(const actor of actors)await sql`delete from neon_auth."user" where email=${actor.email}`;
  }
});
