import { expect, test, devices } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { games, challenges, gameById } from '../../lib/catalog';
import { questions } from '../../lib/games/questions';
import { dayNumber, random } from '../../lib/games/random';

const headings:Record<string,string>={
  quiz:'', written:'Name the', compare:'', order:'Earliest to latest', map:'Find ',
  'football-grid':'Find the links','word-five':'Find the five letters',hangman:'', 'word-search':'Follow the letters',
  crossword:'Two words, one crossing',seven:'Build words',sudoku:'Complete the grid',merge:'Drop and combine',
  memory:'Find the pairs',puzzle:'Restore the picture',snake:'Collect sparks',blocks:'Clear the rows',
  reaction:'React to the signal',aim:'Hit the target',jump:'Time the landing',
};

for(const game of games){
  test('start and interact with '+game.title.en,async({page})=>{
    const errors:Error[]=[];
    page.on('pageerror',(error)=>errors.push(error));
    const response=await page.goto('/en/games/'+game.slug.en);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading',{name:game.title.en,exact:true,level:1})).toBeVisible();
    if(game.engine!=='crossword')await page.getByLabel('Difficulty').selectOption('easy');
    await page.getByRole('button',{name:'Start game'}).click();
    const stage=page.locator('.game-stage');
    await expect(stage.locator('.exercise h2')).toBeVisible();
    const {engine}=game;
    if(headings[engine])await expect(stage.locator('.exercise h2')).toContainText(headings[engine]);
    if(engine==='quiz'||engine==='map'){
      if(engine==='quiz')await stage.locator('.option').first().click();
      else await stage.getByRole('group',{name:'Map choices'}).getByRole('button',{name:'A',exact:true}).click();
      await expect(stage.getByRole('button',{name:'Next round'})).toBeVisible();
    }
    if(engine==='written'){
      await stage.getByLabel('Your answer').fill('A deliberate practice guess');
      await stage.getByRole('button',{name:'Submit',exact:true}).click();
      await expect(stage.getByText('Attempts left: 2',{exact:false})).toBeVisible();
    }
    if(engine==='compare'){
      await stage.getByRole('button',{name:'Higher',exact:true}).click();
      await expect(stage.getByRole('button',{name:'Next round'})).toBeVisible();
    }
    if(engine==='order'){
      await stage.locator('.option').first().click();
      await expect(stage.locator('.option:visible').last()).toContainText('1.');
    }
    if(engine==='sudoku'){
      const empty=stage.locator('.sudoku-grid button').filter({hasText:/^$/}).first();
      const position=(await empty.getAttribute('aria-label'))!.split(' · ')[0];
      const first=stage.getByRole('button',{name:position,exact:false});
      await first.click();
      await first.press('9');
      await expect(first).toContainText('9');
    }
    if(engine==='word-five'){
      await stage.getByRole('button',{name:'Check word'}).click();
      await expect(stage.getByRole('status')).toHaveText('Enter five letters.');
    }
    if(engine==='hangman'){
      await stage.getByRole('button',{name:'A',exact:true}).click();
      await expect(stage.getByRole('button',{name:'A',exact:true})).toBeDisabled();
    }
    if(engine==='seven'){
      await stage.getByRole('button',{name:'Add word'}).click();
      await expect(stage.getByRole('status')).toContainText('at least four letters');
    }
    if(engine==='crossword'){
      await stage.locator('.cross-grid input').first().fill('A');
      await stage.getByRole('button',{name:'Check letters'}).click();
      await expect(stage.getByRole('status')).toContainText('try again');
    }
    if(engine==='word-search'){
      const tiles=stage.locator('.tile-grid button');
      await tiles.first().click();
      await expect(tiles.first()).toHaveClass(/selected/);
    }
    if(engine==='football-grid'){
      await stage.locator('.football-grid button').nth(1).click();
      await expect(stage.locator('.football-grid button').nth(1)).toHaveAttribute('aria-pressed','true');
    }
    if(engine==='memory'){
      const tile=stage.getByRole('button',{name:'Tile 1',exact:true});
      await tile.click();
      await expect(stage.getByRole('button',{name:/Tile 1 · /})).toBeDisabled();
    }
    if(engine==='puzzle'){
      await stage.locator('.slide-tile:enabled').first().click();
      await expect(stage.locator('.counter')).toContainText('1 moves');
    }
    if(engine==='merge'){
      await stage.getByRole('button',{name:'Drop in column 1',exact:true}).click();
      await expect(stage.locator('.merge-filled')).toHaveCount(1);
    }
    if(engine==='snake'){
      await page.keyboard.press('ArrowDown');
      await stage.getByRole('button',{name:'Restart'}).click();
      await expect(stage.locator('.snake-head')).toHaveCount(1);
    }
    if(engine==='blocks'){
      await stage.getByRole('button',{name:'Drop'}).click();
      await expect(stage.locator('.counter')).toContainText('10 pts');
    }
    if(engine==='aim'){
      await stage.getByRole('button',{name:'Target',exact:true}).click();
      await expect(stage.locator('.counter')).toContainText('1 hits');
    }
    if(engine==='reaction'){
      await stage.locator('.react-pad').click();
      await expect(stage.locator('.react-pad')).toContainText('Too early');
    }
    if(engine==='jump'){
      await stage.getByRole('button',{name:'Jump',exact:true}).click();
      await expect.poll(async()=>await stage.locator('.jump-orb').getAttribute('style')).toMatch(/bottom: (?!26%)/);
    }
    expect(errors.map((error)=>error.message)).toEqual([]);
  });
}

test('daily game is deterministic and saves score, streak and share text on this device',async({page, context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.clock.setFixedTime(new Date('2026-11-29T13:10:00Z'));
  const day=dayNumber('2026-11-29');
  const list=questions('flag-master',random(day),5,day);
  await page.goto('/en');
  await page.getByRole('link',{name:'Play the challenge'}).click();
  await expect(page).toHaveURL(/flag-master\?mode=daily$/);
  await page.getByRole('button',{name:'Start game'}).click();
  const pause = page.getByRole('button',{name:'Pause',exact:true});
  await pause.click();
  const resume = page.getByRole('button',{name:'Resume game'});
  await expect(resume).toBeFocused();
  await expect(page.locator('.engine-container')).toHaveAttribute('inert','');
  await resume.press('Escape');
  await expect(pause).toBeFocused();
  await expect(page.locator('.engine-container')).not.toHaveAttribute('inert','');
  for(const [round,question] of list.entries()){
    const option=page.getByRole('button',{name:question.choices[question.correct].en,exact:true});
    await option.click();
    await expect(page.getByText('Correct',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:round===4?'See results':'Next round'}).click();
  }
  await expect(page.locator('.result-number')).toHaveText('500');
  await page.getByRole('button',{name:'Share result'}).click();
  await expect(page.locator('.game-stage').getByRole('status')).toHaveText('Result copied.');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('Flag Sprint · 2026-11-29 · 500 pts');
  await page.getByRole('link',{name:'See your stats'}).click();
  await expect(page.getByText('500 pts').first()).toBeVisible();
  await page.getByRole('link',{name:'Daily challenges',exact:true}).click();
  await expect(page.getByText('Played today')).toBeVisible();
  await expect(page.getByRole('progressbar',{name:'Today on this device'})).toHaveAttribute('value','1');
  await expect(page.getByRole('link',{name:/World Daily/})).toContainText('Flag Sprint');
  await expect(page.getByText('1/5 completed')).toBeVisible();
});

test('guest navigation, preferences, search and accessibility',async({page})=>{
  const errors:string[]=[];
  const failed:string[]=[];
  page.on('pageerror',(error)=>errors.push(error.message));
  page.on('response',(response)=>{if(response.status()>=400)failed.push(response.url()+' '+response.status());});
  await page.goto('/en');
  await expect(page.getByRole('heading',{name:'The daily arcade.'})).toBeVisible();
  const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations.map(({id,nodes})=>({id,targets:nodes.map((node)=>node.target)}))).toEqual([]);
  await page.getByRole('button',{name:'Add to favorites · Lexicon Five'}).click();
  await page.getByRole('link',{name:'Favorites',exact:true}).click();
  await expect(page).toHaveURL(/favorites$/);
  await expect(page.getByRole('heading',{name:'Lexicon Five'})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Lexicon Five'})).toBeVisible();
  const search=page.getByRole('textbox',{name:'Search games'});
  await search.fill('grid nine');
  await search.press('Enter');
  await expect(page.locator('.game-card')).toHaveCount(1);
  await page.getByRole('link',{name:'Grid Nine Logic'}).click();
  await page.getByRole('button',{name:'Change language'}).click();
  await page.getByRole('link',{name:'Español'}).click();
  await expect(page).toHaveURL(/\/es\/juegos\/sudoku/);
  await expect(page.locator('html')).toHaveAttribute('lang','es');
  await page.getByRole('link',{name:'Ajustes',exact:true}).click();
  await page.getByRole('button',{name:'Claro',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.getByRole('button',{name:'Rechazar almacenamiento opcional'}).click();
  await expect(page.getByRole('status')).toHaveText('Preferencias guardadas en este dispositivo.');
  expect(errors).toEqual([]);
  expect(failed.filter((url)=>!url.includes('favicon'))).toEqual([]);
});

test('mobile navigation and touch controls stay visible and fit the viewport',async({browser,baseURL})=>{
  const phone=await browser.newContext({...devices['iPhone 13'],viewport:{width:320,height:680},baseURL});
  try{
    const page=await phone.newPage();
    await page.goto('/es');
    await expect(page.getByRole('link',{name:'Cuenta',exact:true})).toBeVisible();
    await expect(page.getByRole('navigation',{name:'Navegación móvil'})).toBeVisible();
    await page.getByRole('navigation',{name:'Navegación móvil'}).getByRole('link',{name:'Retos'}).tap();
    for(const item of challenges)await expect(page.getByRole('link',{name:new RegExp(item.title.es)}).last()).toBeVisible();
    await expect(page.getByRole('progressbar',{name:'Hoy en este dispositivo'})).toHaveAttribute('value','0');
    expect(await page.locator('.daily-grid').evaluate((grid)=>getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(1);
    const game=gameById('number-merge')!;
    await page.goto('/es/juegos/'+game.slug.es);
    await page.getByRole('button',{name:'Empezar partida'}).tap();
    const exit = page.getByRole('button',{name:'Salir del juego'});
    expect((await exit.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await page.getByRole('button',{name:'Pausar',exact:true}).tap();
    await expect(page.getByRole('heading',{name:'Partida en pausa'})).toBeVisible();
    await page.getByRole('button',{name:'Reanudar partida'}).tap();
    await page.getByRole('button',{name:'Soltar en columna 1'}).tap();
    await expect(page.locator('.merge-filled')).toHaveCount(1);
    const widths=await page.evaluate(()=>({ viewport:window.innerWidth,content:document.documentElement.scrollWidth }));
    expect(widths.content).toBeLessThanOrEqual(widths.viewport);
  }finally{await phone.close();}
});

test('preview SEO, manifest, all playable links and disabled external tracking',async({request,page})=>{
  const root=await request.get('/en');
  expect(root.headers()['x-robots-tag']).toContain('noindex');
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /');
  const manifest=await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  for(const icon of manifest.icons)expect((await request.get(icon.src)).ok()).toBe(true);
  expect((await request.get('/en/games/not-a-game')).status()).toBe(404);
  const network=new Set<string>();
  page.on('request',(request)=>network.add(new URL(request.url()).hostname));
  await page.goto('/en/games');
  await expect(page.locator('.game-card > a')).toHaveCount(games.length);
  expect([...network].filter((host)=>host!=='localhost'&&host!=='127.0.0.1')).toEqual([]);
  for(const card of await page.locator('.game-card > a').all()){
    const target=await card.getAttribute('href');
    expect(target?.startsWith('/en/games/')).toBe(true);
  }
});

test('previously loaded Snake opens and plays offline',async({page,context})=>{
  await page.goto('/en');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.goto('/en/games/snake');
  await page.getByRole('button',{name:'Start game'}).click();
  await expect(page.locator('.snake-head')).toHaveCount(1);
  await expect.poll(()=>page.evaluate(async()=>{
    const cache=await caches.open('kivorra-offline-v2');
    return Boolean(await cache.match('/en/games/snake'));
  })).toBe(true);
  await context.setOffline(true);
  try{
    await page.reload();
    await page.getByRole('button',{name:'Start game'}).click();
    await expect(page.locator('.snake-head')).toHaveCount(1);
  }finally{await context.setOffline(false);}
});

test('endless football advances beyond a short run and ends on demand',async({page})=>{
  await page.goto('/en/games/football-journey?mode=endless');
  await page.getByRole('button',{name:'Start game'}).click();
  const stage=page.locator('.game-stage');
  for(let round=0;round<8;round++){
    await stage.getByRole('button',{name:'Reveal',exact:true}).click();
    await stage.getByRole('button',{name:'Next round',exact:true}).click();
  }
  await expect(stage.locator('.counter')).toContainText('Round 9');
  await stage.getByRole('button',{name:'End run',exact:true}).click();
  await expect(stage.getByRole('heading',{name:'Run complete'})).toBeVisible();
});
