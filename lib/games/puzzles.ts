import { random, shuffled } from './random';
import type { Difficulty } from '../storage';

const size = 9;
const all = (1 << size) - 1;

export function countSudokuSolutions(start: readonly number[], limit = 2): number {
  const grid = [...start];
  const rows = Array<number>(size).fill(0);
  const columns = Array<number>(size).fill(0);
  const boxes = Array<number>(size).fill(0);
  const row = (index: number) => Math.floor(index / size);
  const column = (index: number) => index % size;
  const box = (index: number) => Math.floor(row(index)/3)*3 + Math.floor(column(index)/3);
  for (let index=0; index<grid.length; index++) {
    if (!grid[index]) continue;
    const mask = 1 << (grid[index]-1);
    if ((rows[row(index)] | columns[column(index)] | boxes[box(index)]) & mask) return 0;
    rows[row(index)] |= mask;
    columns[column(index)] |= mask;
    boxes[box(index)] |= mask;
  }
  function solve(): number {
    let cell = -1;
    let available = 0;
    let fewest = size+1;
    for (let index=0; index<grid.length; index++) {
      if (grid[index]) continue;
      const choices = all & ~(rows[row(index)] | columns[column(index)] | boxes[box(index)]);
      if (!choices) return 0;
      let count = 0;
      for (let n=choices; n; n&=n-1) count++;
      if (count<fewest) { cell=index; available=choices; fewest=count; }
      if (count===1) break;
    }
    if (cell<0) return 1;
    let total=0;
    const r=row(cell), c=column(cell), b=box(cell);
    for (let choices=available; choices && total<limit; choices&=choices-1) {
      const mask=choices&-choices;
      grid[cell]=1+Math.log2(mask);
      rows[r]|=mask;
      columns[c]|=mask;
      boxes[b]|=mask;
      total+=solve();
      rows[r]^=mask;
      columns[c]^=mask;
      boxes[b]^=mask;
      grid[cell]=0;
    }
    return Math.min(total,limit);
  }
  return solve();
}

export function makeSudoku(seed: number, difficulty: Difficulty) {
  const rng=random(seed);
  const group=()=>shuffled([0,1,2],rng).flatMap((row)=>shuffled([0,1,2],rng).map((local)=>row*3+local));
  const rows=group(), columns=group();
  const digits=shuffled([1,2,3,4,5,6,7,8,9],rng);
  const solution=rows.flatMap((row)=>columns.map((col)=>digits[(row*3+Math.floor(row/3)+col)%9]));
  const puzzle=[...solution];
  let holes={easy:33,standard:44,hard:51}[difficulty];
  for(const index of shuffled(solution.map((_,i)=>i),rng)){
    if(holes===0) break;
    puzzle[index]=0;
    if(countSudokuSolutions(puzzle)!==1) puzzle[index]=solution[index];
    else holes--;
  }
  return { puzzle, solution };
}

export function pathBetween(start: number, end: number, width: number) {
  const dx=end%width-start%width;
  const dy=Math.floor(end/width)-Math.floor(start/width);
  if(dx && dy && Math.abs(dx)!==Math.abs(dy)) return [];
  const length=Math.max(Math.abs(dx),Math.abs(dy));
  const step=Math.sign(dx)+Math.sign(dy)*width;
  return Array.from({length:length+1},(_,i)=>start+i*step);
}

const headings = [[1,0],[0,1],[1,1],[-1,0],[0,-1],[-1,-1],[1,-1],[-1,1]] as const;
export function makeWordSearch(words: readonly string[], size: number, seed: number) {
  const rng=random(seed);
  const tiles=Array<string>(size**2).fill('');
  const positions: Record<string,number[]>={};
  for(const word of [...words].sort((a,b)=>b.length-a.length)){
    const variants=shuffled(tiles.map((_,i)=>i),rng).flatMap((start)=>shuffled(headings,rng).flatMap(([dx,dy])=>{
      const x=start%size+dx*(word.length-1);
      const y=Math.floor(start/size)+dy*(word.length-1);
      return x<0||y<0||x>=size||y>=size ? [] : [pathBetween(start,y*size+x,size)];
    }));
    const found=variants.find((indices)=>indices.every((position,index)=>!tiles[position]||tiles[position]===word[index]));
    if(!found){
      const fallback=words.map((word,row)=>[word,Array.from({length:word.length},(_,i)=>row*size+i)] as const);
      tiles.fill('');
      for(const [word,path] of fallback) path.forEach((position,index)=>{tiles[position]=word[index];});
      return { tiles:fillLetters(tiles,rng), positions:Object.fromEntries(fallback) };
    }
    found.forEach((position,index)=>{tiles[position]=word[index];});
    positions[word]=found;
  }
  return { tiles:fillLetters(tiles,rng), positions };
}

function fillLetters(tiles: string[], rng: () => number) {
  return tiles.map((letter)=>letter||String.fromCharCode(65+Math.floor(rng()*26)));
}

export function dropTile(column: readonly number[], value: number) {
  const next=[...column];
  let points=0;
  let tile=value;
  while(next.at(-1)===tile){
    next.pop();
    tile*=2;
    points+=tile;
  }
  next.push(tile);
  return { column:next, points };
}

export function adjacentTiles(index: number, size: number): number[] {
  return [index-size, index+size, ...(index%size===0?[]:[index-1]), ...(index%size===size-1?[]:[index+1])]
    .filter((candidate)=>candidate>=0&&candidate<size**2);
}

export function slidingStart(size: number, seed: number) {
  const rng=random(seed);
  const values=Array.from({length:size**2},(_,index)=>index);
  let hole=values.length-1;
  let last=-1;
  for(let step=0;step<(size===3?33:71);step++){
    const neighbors=adjacentTiles(hole,size).filter((index)=>index!==last);
    const next=neighbors[Math.floor(rng()*neighbors.length)];
    [values[hole],values[next]]=[values[next],values[hole]];
    last=hole;
    hole=next;
  }
  return values;
}
