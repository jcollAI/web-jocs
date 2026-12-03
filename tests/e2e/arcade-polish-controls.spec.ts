import {expect, test} from '@playwright/test';

test('arcade arrows and Space affect the game only while it has keyboard focus', async ({page})=>{
  await page.goto('/en/games/falling-blocks');
  await page.getByLabel('Difficulty').selectOption('easy');
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  const board=page.locator('.blocks-board');
  await expect(board).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('.game-stage .counter')).toContainText('10 pts');
  const handled=await page.evaluate(()=>{
    const outside=document.querySelector<HTMLElement>('.stage-toolbar button');
    outside?.focus();
    return !outside?.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',code:'ArrowDown',bubbles:true,cancelable:true}));
  });
  expect(handled).toBe(false);
  await page.getByRole('button',{name:'End run',exact:true}).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading',{name:'Run complete',exact:true})).toBeVisible();
});

test('practice Snake leaves touch scrolling enabled until swipes are turned on',async({page})=>{
  await page.goto('/en/games/snake');
  await page.getByLabel('Difficulty').selectOption('easy');
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  const board=page.locator('.snake-board');
  const swipes=page.getByRole('button',{name:'Swipe controls',exact:true});
  await expect(swipes).toHaveAttribute('aria-pressed','false');
  await expect(board).toHaveCSS('touch-action','auto');
  await swipes.click();
  await expect(board).toHaveCSS('touch-action','none');
  await swipes.click();
  await expect(board).toHaveCSS('touch-action','auto');
});

test('target practice supports arrow navigation without moving focus to the correct answer',async({page})=>{
  await page.goto('/en/games/aim-challenge');
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  const grid=page.getByRole('group',{name:'Target grid',exact:true});
  const first=grid.getByRole('button').nth(0);
  const second=grid.getByRole('button').nth(1);
  await expect(first).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(second).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.game-stage .counter')).toHaveText(/(?:1 hits · 0 misses|0 hits · 1 misses)/);
  await expect(second).toBeFocused();
});
