import { expect, test } from '@playwright/test';
import { questions } from '../../lib/games/questions';
import { random } from '../../lib/games/random';

test('a hard World Cup round offers four credible options, explains mistakes and adds correct answers to the score',async({page})=>{
  const bank=questions('world-cup-vault',random(9),120,undefined,'hard');
  const byPrompt=new Map(bank.map((question)=>[question.prompt.en,question]));
  await page.goto('/en/games/world-cup-vault');
  await page.getByLabel('Difficulty').selectOption('hard');
  await page.getByRole('button',{name:'Start game'}).click();
  const stage=page.locator('.game-stage');
  const options=stage.locator('.option');
  for(let round=1;round<=7;round++){
    await expect(stage.locator('.counter')).toHaveText('Round '+round+' / 7');
    const prompt=await stage.locator('.exercise h2').innerText();
    const question=byPrompt.get(prompt)!;
    expect(question.id).toMatch(/^cup-(?:final|scorer|match)-/);
    await expect(options).toHaveCount(4);
    expect(await options.allTextContents()).toEqual(expect.arrayContaining(question.choices.map(({en})=>expect.stringContaining(en))));
    const correct=question.choices[question.correct].en;
    const answer=round===1 ? question.choices.find(({en})=>en!==correct)!.en : correct;
    await stage.getByRole('button',{name:answer,exact:true}).click();
    if(round===1){
      await expect(stage.getByText('Incorrect',{exact:true})).toBeVisible();
      await expect(stage.getByText('Correct answer',{exact:false})).toContainText(correct);
    }
    await expect(stage.getByRole('link',{name:'Source'})).toHaveAttribute('href',/^https:\/\/www\.(?:archives\.)?fifa\.com/);
    await stage.getByRole('button',{name:round===7?'See results':'Next round'}).click();
  }
  await expect(page.locator('.result-number')).toHaveText('600');
});

test('the new chemistry quiz can be played on mobile in Spanish',async({browser,baseURL})=>{
  const mobile=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true});
  try{
    const page=await mobile.newPage();
    const bank=questions('element-lab',random(19),100,undefined,'hard');
    await page.goto('/es/juegos/laboratorio-elemental');
    await expect(page.getByRole('heading',{name:'Laboratorio Elemental'})).toBeVisible();
    await page.getByLabel('Dificultad').selectOption('hard');
    await page.getByRole('button',{name:'Empezar partida'}).tap();
    const stage=page.locator('.game-stage');
    const prompt=await stage.locator('.exercise h2').innerText();
    expect(prompt).toContain('protones por átomo');
    const question=bank.find((entry)=>entry.prompt.es===prompt)!;
    const correct=question.choices[question.correct].es;
    await stage.getByRole('button',{name:correct,exact:true}).tap();
    await expect(stage.getByText('Correcto',{exact:true})).toBeVisible();
    const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
    expect(fits).toBe(true);
  }finally{await mobile.close();}
});

test('practice avoids replaying questions after a complete round and a reload',async({page})=>{
  const stage=page.locator('.game-stage');
  async function completeRound(){
    await page.goto('/en/games/deep-earth');
    await page.getByLabel('Difficulty').selectOption('hard');
    await page.getByRole('button',{name:'Start game'}).click();
    const prompts: string[]=[];
    for(let i=0;i<7;i++){
      await expect(stage.locator('.counter')).toHaveText('Round '+(i+1)+' / 7');
      prompts.push(await stage.locator('.exercise h2').innerText());
      await stage.locator('.option').first().click();
      await stage.getByRole('button',{name:i===6?'See results':'Next round'}).click();
    }
    await expect(stage.getByRole('heading',{name:'Run complete'})).toBeVisible();
    return prompts;
  }
  const first=await completeRound();
  const second=await completeRound();
  expect(new Set(first).size).toBe(7);
  expect(new Set(second).size).toBe(7);
  expect(second.filter((prompt)=>first.includes(prompt))).toEqual([]);
});
