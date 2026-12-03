import { devices, expect, test } from '@playwright/test';

test('football practice offers five leagues, aggregate options and league-specific players',async({page})=>{
  await page.goto('/en/games/player-radar');
  const league=page.getByRole('combobox',{name:'League',exact:true});
  await expect(league).toBeVisible();
  expect(await league.locator('option').evaluateAll(options=>options.map(o=>(o as HTMLOptionElement).value))).toEqual(
    expect.arrayContaining(['all','top-five','england','spain','italy','germany','france']));
  await league.selectOption('germany');
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'Footballer',exact:true})).toBeVisible();
  const names=await page.locator('#radar-player-names option').evaluateAll(options=>options.map(o=>(o as HTMLOptionElement).value));
  expect(names).toContain('Robert Lewandowski');
  expect(names).not.toContain('Lionel Messi');
  await page.getByRole('combobox',{name:'Footballer',exact:true}).fill('Lionel Messi');
  await page.getByRole('button',{name:'Compare player',exact:true}).click();
  await expect(page.getByText('Choose a player from the available list.')).toBeVisible();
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
