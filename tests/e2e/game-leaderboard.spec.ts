import { expect,test,devices } from '@playwright/test';

test('game pages offer either a verified score or an automatic participation leaderboard',async({page})=>{
  await page.route(/\/api\/game-ranking\?game=(?:number-sequence|capital-challenge)&page=1$/,route=>route.fulfill({
    json:{rankings:[],page:1,total:0,playable:false},
  }));
  await page.goto('/en/games/capital-challenge');
  const leaderboard=page.getByRole('region',{name:'Game leaderboard'});
  await expect(leaderboard.getByRole('link',{name:'Play the verified round'})).toHaveAttribute('href','/en/rankings?challenge=world');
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
      const secondPage=new URL(route.request().url()).searchParams.get('page')==='2';
      return route.fulfill({json:{playable:true,page:secondPage?2:1,total:listed?51:0,rankings:listed?
        [{place:secondPage?51:1,username:secondPage?'AnotherPlayer':'VerifiedPlayer',gamesPlayed:1,durationMs:65000,correctAnswers:5,bestScore:500}]:[]}});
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
    const row=leaderboard.getByRole('listitem').filter({hasText:'VerifiedPlayer'});
    await expect(row).toContainText('Partidas jugadas');
    await expect(row).toContainText('1 min 5 s');
    await expect(row).toContainText('Aciertos');
    await expect(row).toContainText('500 pts');
    await leaderboard.getByRole('button',{name:'Siguiente',exact:true}).tap();
    await expect(leaderboard.getByText('Página 2/2 · 51 jugadores')).toBeVisible();
    await expect(leaderboard.getByRole('listitem').filter({hasText:'AnotherPlayer'})).toContainText('51');
    await leaderboard.getByRole('button',{name:'Anterior',exact:true}).tap();
    await expect(row).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }finally{await mobile.close();}
});
