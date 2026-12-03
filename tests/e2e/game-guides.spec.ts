import { devices,expect,test } from '@playwright/test';

test('mobile game cover, guide, help controls and mode shortcuts work together',async({browser,baseURL})=>{
 const context=await browser.newContext({...devices['iPhone 13'],viewport:{width:320,height:680},baseURL});
 try{
   const page=await context.newPage();
   await page.goto('/en/games/snake');
   const setup=page.getByRole('region',{name:'Game setup'});
   await expect(setup.getByRole('link',{name:'Competitive ranking',exact:true})).toHaveAttribute('href','#competitive');
   await expect(setup.locator('.game-setup-art img')).toBeVisible();
   await page.getByRole('link',{name:'How to play',exact:true}).click();
   const guide=page.getByRole('region',{name:'How to play',exact:true});
   await expect(guide.getByText('Scoring',{exact:true})).toBeVisible();
   await expect(guide.getByText('Controls',{exact:true})).toBeVisible();
   await expect(guide.getByText(/sparks/i).first()).toBeVisible();
   await setup.getByRole('button',{name:'Start game',exact:true}).tap();
   await page.getByRole('button',{name:'Review controls',exact:true}).tap();
   const pause=page.getByRole('group',{name:'Game paused'});
   await expect(pause.getByText(/spark/i).first()).toBeVisible();
   await expect(pause.getByRole('button',{name:'Resume game',exact:true})).toBeFocused();
   await pause.getByRole('button',{name:'Resume game',exact:true}).tap();
   await expect(pause).toHaveCount(0);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 }finally{await context.close();}
});
