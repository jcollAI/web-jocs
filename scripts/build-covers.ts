import { mkdir } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import {
  Atom, Binary, Blocks, BookOpen, CircleDot, Crosshair, Earth, Film, Flag, FlaskConical,
  Footprints, Gauge, GitBranch, Goal, Table, History, Keyboard, Layers, Lightbulb, Map,
  MapPinned, Mountain, Orbit, Puzzle, Radar, Route, Shield, Target, TrendingUp, Trophy, Type,
  Users, Waves, Zap, type LucideIcon,
} from 'lucide-react';
import { games } from '../lib/catalog';

const designs: Record<string, readonly [LucideIcon,string,string]> = {
  'football-journey':[Route,'#23e5a0','#172759'], 'starting-eleven':[Users,'#b5f267','#0b3c41'],
  'football-grid':[Goal,'#f5bb61','#17594e'], 'football-higher-lower':[TrendingUp,'#78e7ff','#222664'],
  'guess-the-player':[Shield,'#c7f36d','#454175'], 'flag-master':[Flag,'#ff9a55','#263789'],
  'country-shape':[Mountain,'#8ceef8','#29427e'], 'capital-challenge':[MapPinned,'#f4de70','#4d348a'],
  'map-finder':[Map,'#55dfc1','#223664'], 'population-battle':[Earth,'#70f5ff','#194269'],
  'daily-word':[Type,'#ffc2f0','#513095'], 'hangman':[Lightbulb,'#ffe47d','#5f3176'],
  'word-search':[Crosshair,'#ff9ba9','#55227c'], 'crossword-challenge':[Keyboard,'#b7b7ff','#613587'],
  'seven-letters':[BookOpen,'#eca6ff','#482561'], 'true-or-false':[CircleDot,'#ffc262','#60324b'],
  'knowledge-battle':[Zap,'#ffa6dc','#7e3a2b'], 'higher-or-lower':[Gauge,'#e7ff85','#2d4856'],
  timeline:[History,'#ffbf92','#5c3160'], 'movie-detective':[Film,'#ff848c','#463060'],
  sudoku:[Table,'#ffce55','#5f3827'], 'number-merge':[Blocks,'#c0f07b','#634a28'],
  'memory-match':[Layers,'#ffaf77','#474576'], 'number-sequence':[Binary,'#f9b376','#633564'],
  'puzzle-master':[Puzzle,'#fff198','#63475a'], snake:[Waves,'#8cff80','#145132'],
  'falling-blocks':[Blocks,'#a5a0ff','#34226c'], 'reaction-test':[Zap,'#ffd37b','#8e3b55'],
  'aim-challenge':[Target,'#ff9bba','#6a345a'], 'endless-jump':[Footprints,'#a6bcff','#45388c'],
  'orbit-logic':[Orbit,'#8ef2f3','#312c80'], 'element-lab':[FlaskConical,'#b7ee77','#247458'],
  'deep-earth':[Atom,'#ff9b59','#763544'], 'world-cup-vault':[Trophy,'#ffeeb0','#665025'],
  'touchline-rivals':[GitBranch,'#c0fa6e','#1d5a68'], 'player-radar':[Radar,'#78e3fb','#3b2873'],
};

const sky = (n:number,ink:string) => Array.from({length:15},(_,i)=>{
  const x=36+(i*131+n*47)%650, y=25+(i*61+n*37)%400;
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(1+i%3)+'" fill="'+ink+'" opacity="0.31"/>';
}).join('');

async function build() {
  const folder='public/art/covers';
  await mkdir(folder,{recursive:true});
  if (Object.keys(designs).length!==games.length) throw new Error('Every game needs a cover design');
  await Promise.all(games.map(async ({id},index)=>{
    const design=designs[id];
    if(!design)throw new Error('Missing cover for '+id);
    const [Icon,ink,base]=design;
    const angle=[-12,6,12,-6][index%4];
    const icon=renderToStaticMarkup(createElement(Icon,{size:188,color:ink,strokeWidth:1.22}));
    const ribbons=index%3===0
      ? '<path d="M245 455 692 0h98L339 455z" fill="'+ink+'" opacity=".12"/>'
      : index%3===1
        ? '<path d="M-20 379Q328 28 744 146M-30 415Q330 71 764 196" fill="none" stroke="'+ink+'" stroke-width="4" opacity=".34"/>'
        : '<path d="M470 12 692 139 692 352 470 474 259 352 259 139Z" fill="none" stroke="'+ink+'" stroke-width="2" opacity=".32"/>';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="448" viewBox="0 0 720 448">'+
      '<defs><radialGradient id="halo" cx="67%" cy="48%" r="74%"><stop stop-color="'+base+'"/><stop offset="1" stop-color="#101022"/></radialGradient></defs>'+
      '<rect width="720" height="448" fill="url(#halo)"/>'+sky(index,ink)+ribbons+
      '<circle cx="454" cy="222" r="152" fill="none" stroke="'+ink+'" opacity=".31"/>'+
      '<circle cx="454" cy="222" r="128" fill="#0f1025" fill-opacity=".55" stroke="'+ink+'" opacity=".88"/>'+
      '<g transform="rotate('+angle+' 454 222) translate(360 128)">'+icon+'</g>'+
      '<path d="M40 39h81M40 39v58M680 408h-81M680 408v-58" fill="none" stroke="'+ink+'" stroke-width="3" opacity=".42"/></svg>';
    await sharp(Buffer.from(svg)).webp({quality:82}).toFile(folder+'/'+id+'.webp');
  }));
}
void build().catch((error)=>{ console.error(error); process.exitCode=1; });
