import test from 'node:test';
import assert from 'node:assert/strict';
import {
  footballScopeLabels,footballScopes,footballScopeDescription,
  footballClubInScope,footballSubjectInScope,footballersForScope,
  radarPlayersForScope,radarGuessForScope,footballStatsForScope,type FootballScope,
} from '../../lib/games/quiz-football-scope';
import { practiceFootballers } from '../../lib/games/football';
import { footballStats } from '../../lib/games/football-stats';

const names=(entries:readonly {name:string}[])=>entries.map(({name})=>name);

test('every configured league has bilingual labels and enough distinct players and pairs',()=>{
  assert.deepEqual(footballScopes,['all','top-five','england','spain','italy','germany','france']);
  assert.ok(footballScopeDescription.en.includes('not nationality'));
  assert.ok(footballScopeDescription.es.includes('no por nacionalidad'));
  for(const scope of footballScopes){
    assert.notEqual(footballScopeLabels[scope].en,footballScopeLabels[scope].es);
    const written=names(footballersForScope(scope));
    const radar=names(radarPlayersForScope(scope));
    assert.equal(new Set(written).size,written.length);
    assert.equal(new Set(radar).size,radar.length);
    assert.ok(written.length>=7,scope);
    assert.ok(radar.length>=7,scope);
    assert.ok(footballStatsForScope(scope).length>=2,scope);
  }
  assert.equal(practiceFootballers.length,33,'original roster untouched for legacy and UTC consumers');
});

test('club career filters do not confuse nationality or current club with past top-flight clubs',()=>{
  const included=(scope:FootballScope,player:string)=>names(footballersForScope(scope)).includes(player);
  assert.ok(included('england','David Beckham'));
  assert.ok(included('spain','David Beckham'));
  assert.ok(included('italy','David Beckham'));
  assert.ok(included('france','David Beckham'));
  assert.equal(included('germany','David Beckham'),false);
  assert.ok(included('germany','Xabi Alonso'),'Spanish midfielder had a Bundesliga spell');
  assert.ok(included('germany','Arjen Robben'),'Dutch winger had a Bundesliga spell');
  assert.ok(included('france','Thierry Henry'),'Monaco academy club entered senior Ligue 1 career');
  assert.equal(included('england','Lionel Messi'),false);
  assert.ok(names(radarPlayersForScope('germany')).includes('Achraf Hakimi'));
  assert.ok(footballClubInScope('mon','france'),'Monaco plays in the French league');
  assert.equal(footballClubInScope('ben','top-five'),false);
});

test('scoped comparison datasets never mix unrelated subjects or rewrite a competition',()=>{
  for(const scope of footballScopes.slice(1)){
    for(const result of footballStatsForScope(scope)){
      const original=footballStats.find(({unit})=>unit.en===result.unit.en&&unit.es===result.unit.es);
      assert.ok(original, scope);
      assert.equal(result.stat,original.stat);
      assert.equal(result.period,original.period);
      assert.equal(result.source,original.source);
      assert.ok(new Set(result.values.map(({value})=>value)).size>=2,scope);
      assert.ok(result.values.every(({name})=>footballSubjectInScope(name.en,scope)),scope);
      assert.ok(result.values.every((entry)=>original.values.includes(entry)),scope);
    }
  }
  assert.equal(footballStatsForScope('all'),footballStats);
  const scope=footballStatsForScope('france');
  const wc=scope.find((set)=>set.period==='2022');
  assert.ok(wc,'past club association can include a separate international competition');
  assert.ok(wc.unit.en.includes('World Cup'));
  assert.equal(wc.values.some(({name})=>name.en==='Ritsu Dōan'),false);
  assert.equal(footballStatsForScope('top-five').flatMap(({values})=>values).some(({name})=>name.en==='Celtic'),false);
  assert.equal(footballStatsForScope('top-five').flatMap(({values})=>values).some(({name})=>name.en==='FC Porto'),false);
});

test('the unrestricted practice rosters include sourced legends who never played in the top five',()=>{
  const legends=['Pelé','Eusébio','Rogério Ceni','Lev Yashin'];
  for(const name of legends){
    const player=footballersForScope('all').find((entry)=>entry.name===name);
    assert.ok(player?.source.startsWith('https://'),name);
    assert.ok(radarPlayersForScope('all').some((entry)=>entry.name===name),name);
    assert.equal(footballSubjectInScope(name,'top-five'),false,name);
    assert.ok(!footballersForScope('top-five').some(entry=>entry.name===name),name);
  }
  assert.equal(footballersForScope('all').length-footballersForScope('top-five').length,4);
  assert.equal(radarPlayersForScope('all').length-radarPlayersForScope('top-five').length,4);
  assert.equal(radarGuessForScope('pele','all')?.name,'Pelé');
  assert.equal(radarGuessForScope('pele','top-five'),undefined);
});
