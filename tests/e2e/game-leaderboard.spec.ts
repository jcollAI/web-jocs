import { expect,test,devices } from '@playwright/test';

test('game pages offer either a verified score or an automatic participation leaderboard',async({page})=>{
  await page.route(/\/api\/game-ranking\?game=(?:number-sequence|capital-challenge)&page=1$/,route=>route.fulfill({
    json:{rankings:[],page:1,total:0,playable:true},
  }));
  await page.goto('/en/games/capital-challenge');
  const leaderboard=page.getByRole('region',{name:'Game leaderboard'});
  await expect(leaderboard.getByRole('button',{name:'Start ranked run'})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Leaderboards'})).toHaveCount(0);
  await page.goto('/en/rankings?challenge=world');
  await expect(page).toHaveURL(/\/en\/games\/capital-challenge#competitive$/);
  const token='00000000-0000-4000-8000-000000000033';
  let saved=false;
  await page.route(/\/api\/game-activity(?:\?game=snake&page=1)?$/,route=>{
    if(route.request().method()==='GET')return route.fulfill({json:{page:1,total:saved?1:0,rankings:saved?[
      {username:'Player-0fe45abcdef0',place:1,gamesPlayed:1,durationMs:4200},
    ]:[]}});
    const body=route.request().postDataJSON();
    expect(body.game).toBe('snake');
    if(body.action==='start'){
      expect(body).toEqual({action:'start',game:'snake'});
      return route.fulfill({json:{token}});
    }
    expect(body).toEqual({action:'finish',game:'snake',token});
    saved=true;
    return route.fulfill({json:{saved:true}});
  });
  await page.goto('/en/games/snake');
  await expect(leaderboard).toBeVisible();
  await page.getByText('Participation leaderboard',{exact:true}).click();
  await page.getByRole('button',{name:'Start game'}).click();
  await page.getByRole('button',{name:'End run'}).click();
  const participant=page.getByRole('listitem').filter({hasText:'Player-0fe45abcdef0'});
  await expect(participant).toContainText('Recorded games');
  await expect(participant).toContainText('4 s');
  await expect(participant).not.toContainText('Correct answers');
});

test('320px game entry shows a pseudonym and verified stats during a full ranked play flow',async({browser,baseURL})=>{
  const mobile=await browser.newContext({...devices['iPhone 13'],viewport:{width:320,height:680},baseURL});
  const page=await mobile.newPage();
  let round=0;
  let listed=false;
  await page.route(/\/api\/game-ranking(?:\?game=number-sequence&page=[12])?$/,async(route)=>{
    if(route.request().method()==='GET'){
      expect(new URL(route.request().url()).searchParams.get('page')).toBe('1');
      return route.fulfill({json:{playable:true,page:1,total:listed?73:0,
        viewer:{alias:'Player-outside',place:listed?73:null},rankings:listed?
          Array.from({length:50},(_,i)=>({place:i+1,username:'VerifiedPlayer-'+(i+1),gamesPlayed:1,durationMs:65000,correctAnswers:5,bestScore:500})):[]}});
    }
    const data=route.request().postDataJSON();
    expect(data.game).toBe('number-sequence');
    if(data.action==='answer'){
      expect(data.round).toBe(round);
      expect(data.choice).toBe(0);
      round++;
      listed=round===5;
    }
    const prompt='2 · 4 · '+(6+round)+' · ?';
    await route.fulfill({json:{view:{id:'00000000-0000-4000-8000-000000000001',day:'2026-12-02',round,correctAnswers:round,
      state:listed?'complete':'playing',...(!listed&&{question:{prompt:{en:prompt,es:prompt},choices:[{en:'8',es:'8'},{en:'9',es:'9'}]}})},
      ...(data.action==='answer'&&{feedback:{correct:true,correctAnswer:{en:'8',es:'8'},explanation:{en:'Add 2.',es:'Suma 2.'}}})}});
  });
  try{
    await page.goto('/es/juegos/secuencias-de-numeros');
    const leaderboard=page.getByRole('region',{name:'Clasificación del juego'});
    await leaderboard.getByRole('button',{name:'Empezar la ronda verificada de hoy'}).tap();
    for(let i=0;i<5;i++){
      await leaderboard.getByRole('button',{name:'8',exact:true}).tap();
      await leaderboard.getByRole('button',{name:i===4?'Ver resultado':'Siguiente pregunta clasificatoria'}).tap();
    }
    await expect(leaderboard.getByRole('heading',{name:'Ronda verificada completada'})).toBeFocused();
    const world=leaderboard.getByRole('list',{name:'Top 50 mundial'});
    await expect(world.getByRole('listitem')).toHaveCount(50);
    const row=world.getByRole('listitem').first();
    await expect(row).toContainText('Partidas jugadas');
    await expect(row).toContainText('1 min 5 s');
    await expect(row).toContainText('Aciertos');
    await expect(row).toContainText('500 pts');
    const personal=leaderboard.getByRole('region',{name:'Tu puesto mundial'});
    await expect(personal).toContainText('Player-outside');
    await expect(personal).toContainText('#73');
    await expect(world.getByText('Player-outside')).toHaveCount(0);
    await expect(leaderboard.getByRole('button',{name:'Siguiente',exact:true})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }finally{await mobile.close();}
});

test('Snake puts world standings below the game and distinguishes an unranked player and a guest',async({page})=>{
  const rows=Array.from({length:50},(_,i)=>({place:i+1,alias:'Player-'+(i+1),gamesPlayed:1,
    durationMs:4200,best:50-i,correct:1,bestMoves:null}));
  let viewer:{alias:string;place:number|null}|null={alias:'Player-7',place:7};
  await page.route(/\/api\/ranked-play\?game=snake&locale=en&page=1$/,route=>route.fulfill({
    json:{rankings:rows,page:1,total:60,metric:'points',playable:true,viewer},
  }));
  await page.goto('/en/games/snake');
  const board=page.getByRole('region',{name:'Game leaderboard'});
  const personal=board.getByRole('region',{name:'Your world ranking'});
  await expect(personal).toContainText('#7');
  await expect(board.getByRole('listitem').nth(6)).toHaveAttribute('data-viewer','true');
  await expect(board.getByRole('list',{name:'World top 50'}).getByRole('listitem')).toHaveCount(50);
  expect(await page.getByRole('button',{name:'Start game'}).evaluate(el=>
    Boolean(el.compareDocumentPosition(document.getElementById('competitive')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  viewer={alias:'Player-unranked',place:null};
  await page.reload();
  await expect(personal).toContainText('Player-unranked');
  await expect(personal).toContainText('Not ranked yet');
  viewer=null;
  await page.reload();
  await expect(personal.getByRole('link',{name:'Sign in to see your position'})).toHaveAttribute('href','/en/account');
  await expect(personal).not.toContainText('Player-unranked');
});
