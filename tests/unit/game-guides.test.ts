import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { games } from '../../lib/catalog';
import { gameGuide, hasEveryGameGuide } from '../../lib/games/guides';

test('every one of the 36 games has its own complete bilingual practice guide',()=>{
  assert.equal(games.length,36);
  assert(hasEveryGameGuide());
  const objectives=new Set<string>();
  for(const game of games){
    const guide=gameGuide(game.id);
    assert(guide.steps.length>=2&&guide.steps.length<=4,game.id);
    for(const text of [guide.objective,...guide.steps,guide.score,guide.tip,guide.controls])
      assert(text.en.trim().length>4&&text.es.trim().length>4,game.id);
    objectives.add(guide.objective.en);
  }
  assert.equal(objectives.size,games.length);
});

test('each game has a distinct, small original WebP cover with the approved aspect ratio',async()=>{
  const results=await Promise.all(games.map(async(game)=>{
    const cover=await readFile(new URL('../../public/art/covers/'+game.id+'.webp',import.meta.url));
    const m=await sharp(cover).metadata();
    assert.equal(m.format,'webp',game.id);
    assert.equal(m.width,720,game.id);
    assert.equal(m.height,448,game.id);
    assert(cover.length<30_000,game.id);
    return createHash('sha256').update(cover).digest('hex');
  }));
  assert.equal(new Set(results).size,36);
});
