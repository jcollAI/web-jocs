import { expect,test,devices } from '@playwright/test';
import { verifyNormalArcade } from '../../lib/server/normal-arcade';

const run='00000000-0000-4000-8000-000000000033';
const nickname='RealPilot';
test('the ordinary mobile Snake board submits its verified score without a second game',async({browser,baseURL})=>{
  test.skip(process.env.KIVORRA_MOCK_ACCOUNT!=='true','Run with an isolated simulated account environment.');
  const c=await browser.newContext({...devices['iPhone 13'],viewport:{width:320,height:680},baseURL});
  const page=await c.newPage();
  let save=false,starts=0;
  try{
    await page.route('**/api/account/progress',route=>route.fulfill({json:{account:run,progress:{favorites:[],recent:[],visited:[],results:[]}}}));
    await page.route('**/api/normal-ranking**',route=>{
      if(route.request().method()==='GET') return route.fulfill({json:{
        viewer:{alias:nickname,place:save?73:null},rankings:Array.from({length:50},(_,i)=>
          ({place:i+1,alias:'Player-'+i,best:7500-i,correct:1,games_played:1,duration_ms:3000})),
      }});
      const body=route.request().postDataJSON();
      expect(body.game).toBe('snake');
      if(body.action==='start'){
        starts++;
        return route.fulfill({json:{id:run,seed:123}});
      }
      expect(body.action).toBe('finish');
      expect(body.run).toBe(run);
      expect(body).not.toHaveProperty('score');
      const validated=verifyNormalArcade('snake',123,body.trace);
      expect(validated?.score).toBe(100);
      save=true;
      return route.fulfill({json:{saved:true,...validated}});
    });
    await page.goto('/en/games/snake');
    await expect(page.getByText('Your verified score counts automatically',{exact:false})).toBeVisible();
    await expect(page.getByRole('button',{name:'Start ranked run'})).toHaveCount(0);
    await page.getByRole('button',{name:'Start game'}).tap();
    await expect(page.getByLabel('Snake board')).toBeVisible();
    await expect(page.getByText('Added to the world ranking')).toBeVisible();
    expect(starts).toBe(1);
    const personal=page.getByRole('region',{name:'Your world ranking'});
    await expect(personal).toContainText(nickname);
    await expect(personal).toContainText('#73');
    const standings=page.getByRole('list',{name:'World top 50'});
    await expect(standings.getByRole('listitem')).toHaveCount(50);
    await expect(standings.getByText(nickname)).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }finally{await c.close();}
});

test('guest play works without a verification session and previous links reach the in-game leaderboard',async({page})=>{
  await page.route('**/api/normal-ranking**',route=>{
    expect(route.request().method()).toBe('GET');
    return route.fulfill({json:{viewer:null,rankings:[]}});
  });
  await page.goto('/en/rankings?challenge=world');
  await expect(page).toHaveURL(/\/en\/games\/capital-challenge#competitive$/);
  await expect(page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Leaderboards'})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Sign in to see your position'})).toBeVisible();
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.getByText('Round 1 / 5')).toBeVisible();
});
