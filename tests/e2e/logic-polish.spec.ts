import {expect, test, type Page} from '@playwright/test';
import {makeSudoku} from '../../lib/games/puzzles';

async function start(page:Page, path:string){
  await page.setViewportSize({width:320,height:780});
  await page.addInitScript(()=>{
    const real=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=<T extends Exclude<BufferSource, ArrayBuffer>>(values:T):T=>{
      if(values instanceof Uint32Array&&values.length===1){values[0]=42;return values;}
      return real(values);
    };
  });
  await page.goto('/en/games/'+path);
  await page.getByRole('button',{name:'Start game'}).click();
  return page.locator('.game-stage');
}

test('Sudoku has a usable mobile number pad, does not wrap across rows, and names incorrect entries',async({page})=>{
  const stage=await start(page,'sudoku');
  const board=stage.getByRole('group',{name:'Sudoku grid'});
  const cells=board.getByRole('button');
  const keypad=stage.getByRole('group',{name:'Sudoku number pad'});
  await expect(cells).toHaveCount(81);
  await cells.nth(8).focus();
  await page.keyboard.press('ArrowRight');
  await expect(cells.nth(8)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(cells.nth(17)).toBeFocused();
  const {puzzle,solution}=makeSudoku(42,'standard');
  const fixed=puzzle.findIndex(value=>value!==0), empty=puzzle.findIndex(value=>value===0);
  await cells.nth(fixed).click();
  await expect(keypad.getByRole('button',{name:'Enter 1',exact:true})).toBeDisabled();
  await cells.nth(empty).click();
  const wrong=solution[empty]===9?1:solution[empty]+1;
  await keypad.getByRole('button',{name:'Enter '+wrong,exact:true}).click();
  await stage.getByRole('button',{name:'Check entries'}).click();
  await expect(stage.getByRole('status')).toHaveText('1 incorrect entry is marked.');
  await expect(cells.nth(empty)).toHaveAttribute('aria-label',/incorrect/);
  await keypad.getByRole('button',{name:'Clear cell'}).click();
  await expect(cells.nth(empty)).toHaveText('');
  expect(await keypad.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=320)).toBe(true);
});

test('memory clearly holds a mismatch until the next turn and restores keyboard focus',async({page})=>{
  const stage=await start(page,'memory-match');
  const board=stage.getByRole('group',{name:'Memory board'});
  const tiles=board.getByRole('button');
  await tiles.first().focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(stage.getByRole('status')).toContainText('Not a match.');
  await expect(tiles.nth(2)).toBeDisabled();
  await expect(board.locator('.wrong')).toHaveCount(2);
  await stage.getByRole('button',{name:'Turn tiles back'}).click();
  await expect(tiles.nth(1)).toBeFocused();
  await expect(tiles.nth(2)).toBeEnabled();
  await expect(stage.locator('.counter')).toContainText('1 moves');
});

test('tile puzzle can slide from the keyboard and merge buttons accept number shortcuts',async({page})=>{
  let stage=await start(page,'puzzle-master');
  const puzzle=stage.getByRole('group',{name:'Sliding puzzle board'});
  await expect(puzzle.getByRole('img',{name:'Empty space'})).toBeVisible();
  const gap=await puzzle.locator('.tile').evaluateAll(nodes=>nodes.findIndex(node=>node.getAttribute('aria-label')==='Empty space'));
  expect(gap).toBeGreaterThanOrEqual(0);
  await puzzle.focus();
  await page.keyboard.press(gap%3===2?'ArrowLeft':'ArrowRight');
  await expect(stage.locator('.counter')).toContainText('1 moves');
  await expect(puzzle).toBeFocused();

  await page.goto('/en/games/number-merge');
  await page.getByRole('button',{name:'Start game'}).click();
  stage=page.locator('.game-stage');
  await stage.getByRole('button',{name:'Drop in column 1'}).focus();
  await page.keyboard.press('2');
  await expect(stage.locator('.merge-grid .merge-filled')).toHaveCount(1);
  await expect(stage.locator('.counter')).toContainText('1 /');
});
