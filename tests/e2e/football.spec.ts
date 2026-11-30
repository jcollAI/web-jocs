import { expect,test } from '@playwright/test';

test('football clues, lineup, cross reveal and comparison filters work',async({page})=>{
  await page.goto('/en/games/football-journey');
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.locator('.route-badges [data-club-badge]').first()).toBeVisible();
  await page.goto('/en/games/guess-the-player');
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.locator('.initial-clues li')).toHaveCount(2);
  await page.goto('/en/games/starting-eleven');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Match').selectOption('0');
  await page.getByLabel('Player for Goalkeeper').fill('valdes');
  await page.getByRole('button',{name:'Check player'}).click();
  await expect(page.locator('.lineup-board')).toContainText('Víctor Valdés');
  await page.goto('/en/games/football-grid');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByRole('button',{name:'Reveal this square'}).click();
  await expect(page.locator('.football-grid .revealed')).toHaveCount(1);
  await page.goto('/en/games/football-higher-lower');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Statistic').selectOption('goals');
  await page.getByLabel('Period').selectOption('2024/25');
  await expect(page.locator('.exercise h2')).toHaveText('Goals · Champions League 2024/25');
  await page.getByLabel('Statistic').selectOption('penalties');
  await page.getByLabel('Period').selectOption('total');
  await expect(page.locator('.exercise h2')).toContainText('penalties saved');
  await page.getByRole('button',{name:'Higher',exact:true}).click();
  await expect(page.getByRole('button',{name:'Next round'})).toBeVisible();
});

test('the new football games accept local turns and provide similarity clues',async({page})=>{
  await page.goto('/en/games/touchline-rivals');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Opponent').selectOption('local');
  await page.getByRole('button',{name:'Pass and block'}).click();
  await expect(page.locator('.territory-0')).toHaveCount(1);
  await expect(page.locator('.exercise form label')).toContainText('Player 2');
  await page.goto('/en/games/player-radar?mode=daily');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Footballer',{exact:true}).fill('Messi');
  await page.getByRole('button',{name:'Compare player'}).click();
  await expect(page.locator('.radar-results li')).toHaveCount(1);
  await expect(page.locator('.radar-results li')).toContainText('Clubs in common');
});


test('the match clock stops after a turn and decides the winner when time expires',async({page})=>{
  await page.clock.install();
  await page.goto('/en/games/touchline-rivals');
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByLabel('Opponent').selectOption('local');
  await page.getByLabel('Time per player').selectOption('60');
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.clock.fastForward(30_000);
  await page.getByRole('button',{name:'Resume game'}).click();
  await page.clock.fastForward(10_000);
  await page.getByRole('button',{name:'Pass and block'}).click();
  await expect(page.getByRole('group',{name:'Match clocks'})).toContainText('Player 1 · 50 s');
  await page.clock.fastForward(61_000);
  await expect(page.getByText('Time expired · Player 1 · wins')).toBeVisible();
});
