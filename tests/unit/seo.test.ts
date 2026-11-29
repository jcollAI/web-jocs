import assert from 'node:assert/strict';
import test from 'node:test';

test('authorized production origin emits reciprocal canonicals and an indexable sitemap',async()=>{
  process.env.SITE_URL='https://arcade.example.test';
  process.env.ENABLE_INDEXING='true';
  delete process.env.VERCEL_ENV;
  const [{default:sitemap},{default:robots},{seo}]=await Promise.all([
    import('../../app/sitemap'),import('../../app/robots'),import('../../lib/seo'),
  ]);
  const urls=sitemap();
  const en='https://arcade.example.test/en/games/football-journey';
  const es='https://arcade.example.test/es/juegos/adivina-el-futbolista';
  assert.ok(urls.length>60);
  assert.deepEqual(urls.find(({url})=>url===en)?.alternates?.languages,{en,es,'x-default':en});
  assert.deepEqual(urls.find(({url})=>url===es)?.alternates?.languages,{en,es,'x-default':en});
  assert.equal(robots().sitemap,'https://arcade.example.test/sitemap.xml');
  assert.equal(seo('en','Arcade','Test',(locale)=>'/'+locale).alternates?.canonical,'/en');
});
