import { devices, expect, test } from '@playwright/test';

test('football practice offers five leagues, aggregate options and league-specific players',async({page})=>{
  await page.goto('/en/games/player-radar');
  const league=page.getByRole('combobox',{name:'League',exact:true});
  await expect(league).toBeVisible();
  expect(await league.locator('option').evaluateAll(options=>options.map(o=>(o as HTMLOptionElement).value))).toEqual(
    expect.arrayContaining(['all','top-five','england','spain','italy','germany','france']));
  await league.selectOption('germany');
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  const input=page.getByRole('textbox',{name:'Footballer',exact:true});
  await input.fill('Lewandowski');
  await expect(page.getByRole('button',{name:'Choose Robert Lewandowski'})).toBeVisible();
  await input.fill('Lionel Messi');
  await expect(page.getByRole('group',{name:'Matching players'})).toHaveCount(0);
  await page.getByRole('button',{name:'Compare player',exact:true}).click();
  await expect(page.getByText('Player not found. Type at least two letters for suggestions.')).toBeVisible();
});

test('non-football filters work at 320px and are absent from fixed dailies',async({browser,baseURL})=>{
  const ctx=await browser.newContext({...devices['iPhone 13'],viewport:{width:320,height:680},baseURL});
  try{
    const page=await ctx.newPage();
    await page.goto('/en/games/flag-master');
    const select=page.getByRole('combobox',{name:'Question filter',exact:true});
    await select.selectOption('oceania');
    await page.getByRole('button',{name:'Start game',exact:true}).tap();
    const src=await page.getByRole('img',{name:'Mystery flag'}).getAttribute('src');
    expect(src).toMatch(/\/(au|nz)\.svg/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.goto('/en/games/flag-master?mode=daily');
    await expect(select).toHaveCount(0);
    await expect(page.getByText('Daily challenge',{exact:true})).toBeVisible();
  }finally{await ctx.close();}
});
