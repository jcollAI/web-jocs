import { expect, test } from '@playwright/test';
import { crosswords } from '../../lib/games/word-data';

test.use({hasTouch:true});

test('word search practice has a single keyboard stop, navigable tiles and a touch clear button',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/en/games/word-search');
  await page.getByLabel('Difficulty').selectOption('hard');
  await page.getByRole('button',{name:'Start game'}).click();
  const stage=page.locator('.game-stage');
  const grid=stage.getByRole('group',{name:'Letter grid'});
  const tiles=grid.getByRole('button');
  await expect(tiles).toHaveCount(121);
  await expect(grid.locator('button[tabindex="0"]')).toHaveCount(1);
  await tiles.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(tiles.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(tiles.nth(12)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(tiles.nth(12)).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Escape');
  await expect(tiles.nth(12)).toHaveAttribute('aria-pressed','false');
  await tiles.nth(6).tap();
  await expect(tiles.nth(6)).toHaveAttribute('aria-pressed','true');
  await stage.getByRole('button',{name:'Clear selection'}).tap();
  await expect(tiles.nth(6)).toHaveAttribute('aria-pressed','false');
  expect(await grid.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
});

test('crossword reports empty squares and follows the selected clue while typing',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/en/games/crossword-challenge');
  await page.getByRole('button',{name:'Start game'}).click();
  const stage=page.locator('.game-stage');
  const clues=stage.getByRole('group',{name:'Clue direction'});
  await stage.getByRole('button',{name:'Check letters'}).click();
  await expect(stage.getByRole('status')).toContainText('Blank squares left');
  const paragraphs=await stage.locator('.exercise p').allTextContents();
  const puzzle=crosswords.en.find(item=>paragraphs.some(text=>text.includes(item.acrossClue)));
  expect(puzzle).toBeTruthy();
  await clues.getByRole('button',{name:'Across',exact:true}).click();
  await expect(clues.getByRole('button',{name:'Across',exact:true})).toHaveAttribute('aria-pressed','true');
  for(const letter of puzzle!.across){
    await page.keyboard.type(letter);
  }
  await clues.getByRole('button',{name:'Down',exact:true}).click();
  await expect(clues.getByRole('button',{name:'Down',exact:true})).toHaveAttribute('aria-pressed','true');
  const highlighted=stage.locator('.cross-grid input.selected');
  await expect(highlighted).toHaveCount(puzzle!.down.length);
  await highlighted.first().focus();
  for(const letter of puzzle!.down){
    await page.keyboard.type(letter);
  }
  await stage.getByRole('button',{name:'Check letters'}).click();
  await expect(stage.getByRole('status')).toHaveText('Every letter fits.');
  await expect(stage.getByRole('button',{name:'See results'})).toBeVisible();
});

test('hangman accepts a typed letter and seven letters offers mobile undo and useful empty feedback',async({page})=>{
  await page.goto('/en/games/hangman');
  await page.getByRole('button',{name:'Start game'}).click();
  const stage=page.locator('.game-stage');
  const group=stage.getByRole('group',{name:'Letter keyboard'});
  await group.getByRole('button',{name:'A',exact:true}).focus();
  await page.keyboard.press('E');
  await expect(group.getByRole('button',{name:'E',exact:true})).toBeDisabled();
  await expect(stage.getByRole('status')).toContainText('E');
  await page.goto('/en/games/seven-letters');
  await page.getByRole('button',{name:'Start game'}).click();
  await stage.getByRole('button',{name:'Add word'}).click();
  await expect(stage.getByRole('status')).toHaveText('Enter a word with at least four letters.');
  const letter=stage.getByRole('button',{name:/^Required letter/});
  await letter.click();
  await expect(stage.getByLabel('Your word')).not.toHaveValue('');
  await stage.getByRole('button',{name:'Delete last letter'}).click();
  await expect(stage.getByLabel('Your word')).toHaveValue('');
});
