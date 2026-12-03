import {expect,test} from '@playwright/test';

test('Crossclub is keyboard navigable and reveals do not earn points on a 320px layout',async({page})=>{
  await page.setViewportSize({width:320,height:780});
  await page.goto('/en/games/football-grid');
  await page.getByRole('button',{name:'Start game'}).click();
  const grid=page.getByRole('group',{name:'Club crossing grid'});
  const squares=grid.getByRole('button');
  await squares.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(squares.nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(squares.nth(1)).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Reveal this square'}).click();
  await expect(grid.locator('.revealed')).toHaveCount(1);
  await expect(page.getByText(/^Revealed \(no points\):/)).toBeVisible();
  await expect(page.getByText(/^Solved 0 \/ \d+ · 0 pts/)).toBeVisible();
  expect(await grid.evaluate((element)=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
});

test('Starting Eleven distinguishes an assisted slot from a scored correct name',async({page})=>{
  await page.goto('/en/games/starting-eleven');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Match').selectOption('0');
  await page.getByRole('button',{name:'Reveal position'}).click();
  const lineup=page.getByRole('group',{name:'Starting lineup positions'});
  await expect(lineup.locator('.revealed')).toContainText('Víctor Valdés');
  await expect(page.getByText(/^Filled 1 \/ 11 · Correct guesses 0 · 0 pts$/)).toBeVisible();
  await page.getByLabel('Player for Right-back').fill('Dani Alves');
  await page.getByRole('button',{name:'Check player'}).click();
  await expect(lineup.locator('.right')).toContainText('Dani Alves');
  await expect(page.getByText(/^Filled 2 \/ 11 · Correct guesses 1 · 100 pts$/)).toBeVisible();
});

test('Touchline shows the next local player and Radar suggestions work without a native list',async({page})=>{
  await page.setViewportSize({width:360,height:780});
  await page.goto('/en/games/touchline-rivals');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Opponent').selectOption('local');
  await expect(page.getByText('Turn: Player 1')).toBeVisible();
  await page.getByRole('button',{name:'Pass and block'}).click();
  await expect(page.getByText('Turn: Player 2')).toBeVisible();
  await expect(page.getByText('Turn passed. Space blocked.')).toBeVisible();

  await page.goto('/en/games/player-radar?mode=daily');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Footballer',{exact:true}).fill('Mes');
  await page.getByRole('group',{name:'Matching players'}).getByRole('button',{name:'Choose Lionel Messi'}).click();
  await expect(page.locator('.radar-results li')).toContainText('Lionel Messi');
});
