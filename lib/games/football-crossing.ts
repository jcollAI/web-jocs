import { clubs, footballers, practiceFootballers, type ClubId } from './football';
import { normalize, random, shuffled } from './random';

type Player = { name: string; aliases: readonly string[]; clubs: readonly ClubId[] };
type ClubPair = readonly [ClubId, ClubId];

const extra: readonly [string, string, readonly ClubId[]][] = [
  ['Cesc Fàbregas','fabregas',['ars','bar','che']],
  ['Pierre-Emerick Aubameyang','aubameyang',['mil','dor','ars','bar','che']],
  ['Alexis Sánchez','alexis',['bar','ars','mun','inter']],
  ['Olivier Giroud','giroud',['ars','che','mil']],
  ['Petr Čech','cech',['che','ars']],
  ['Kai Havertz','havertz',['che','ars']],
  ['David Luiz','david luiz',['ben','che','psg','ars']],
  ['William Gallas','gallas',['che','ars']],
  ['Emmanuel Petit','petit',['ars','bar','che']],
  ['Marc Overmars','overmars',['aja','ars','bar']],
  ['Thomas Vermaelen','vermaelen',['aja','ars','bar']],
  ['Alex Song','song',['ars','bar']],
  ['Mohamed Salah','salah',['che','liv']],
  ['Daniel Sturridge','sturridge',['man','che','liv']],
  ['Joe Cole','joe cole',['che','liv']],
  ['Raheem Sterling','sterling',['liv','man','che','ars']],
  ['Yossi Benayoun','benayoun',['liv','che','ars']],
  ['Nicolas Anelka','anelka',['psg','ars','rma','liv','man','che','juv']],
  ['Kolo Touré','kolo toure',['ars','man','liv']],
  ['Emmanuel Adebayor','adebayor',['ars','man','rma']],
  ['Samir Nasri','nasri',['ars','man']],
  ['Gaël Clichy','clichy',['ars','man']],
  ['Bacary Sagna','sagna',['ars','man']],
  ['Yaya Touré','yaya toure',['bar','man']],
  ['İlkay Gündoğan','gundogan',['dor','man','bar']],
  ['Ferran Torres','ferran',['val','man','bar']],
  ['David Silva','david silva',['val','man']],
  ['João Cancelo','cancelo',['ben','val','inter','juv','man','bay','bar']],
  ['Leroy Sané','sane',['man','bay']],
  ['Owen Hargreaves','hargreaves',['bay','mun','man']],
  ['Lukas Podolski','podolski',['bay','ars','inter']],
  ['Lassana Diarra','lassana diarra',['che','ars','rma','psg']],
  ['Michael Owen','michael owen',['liv','rma','mun']],
  ['Xabi Alonso','xabi alonso',['liv','rma','bay']],
  ['Nuri Şahin','nuri sahin',['dor','rma','liv']],
  ['Philippe Coutinho','coutinho',['inter','liv','bar','bay']],
  ['Ivan Perišić','perisic',['dor','inter','bay']],
  ['Mario Götze','gotze',['dor','bay']],
  ['Mats Hummels','hummels',['bay','dor']],
  ['Arjen Robben','robben',['che','rma','bay']],
  ['Toni Kroos','kroos',['bay','rma']],
  ['James Rodríguez','james rodriguez',['rma','bay']],
  ['Xherdan Shaqiri','shaqiri',['bay','inter','liv']],
  ['Mario Balotelli','balotelli',['inter','man','mil','liv']],
  ['Mario Mandžukić','mandzukic',['bay','atm','juv','mil']],
  ['Mark van Bommel','van bommel',['bar','bay','mil']],
  ['Edgar Davids','davids',['aja','mil','juv','bar','inter']],
  ['Patrick Vieira','vieira',['mil','ars','juv','inter','man']],
  ['Dani Alves','dani alves',['bar','juv','psg']],
  ['Maxwell','maxwell',['aja','inter','bar','psg']],
  ['Thiago Motta','thiago motta',['bar','atm','inter','psg']],
  ['Mauro Icardi','icardi',['inter','psg']],
  ['Gonzalo Higuaín','higuain',['rma','nap','juv','mil','che']],
  ['Álvaro Morata','morata',['rma','juv','che','atm','mil']],
  ['Mateo Kovačić','kovacic',['inter','rma','che','man']],
  ['Achraf Hakimi','hakimi',['rma','dor','inter','psg']],
  ['Theo Hernández','theo hernandez',['rma','mil']],
  ['Brahim Díaz','brahim diaz',['man','rma','mil']],
  ['Christian Pulisic','pulisic',['dor','che','mil']],
  ['Ruben Loftus-Cheek','loftus cheek',['che','mil']],
  ['Fikayo Tomori','tomori',['che','mil']],
  ['Romelu Lukaku','lukaku',['che','mun','inter','nap']],
  ['Alex Telles','alex telles',['inter','mun']],
  ['Matteo Darmian','darmian',['mil','mun','inter']],
  ['Ashley Young','ashley young',['mun','inter']],
  ['Henrikh Mkhitaryan','mkhitaryan',['dor','mun','ars','inter']],
  ['Christian Eriksen','eriksen',['aja','inter','mun']],
  ['Matthijs de Ligt','de ligt',['aja','juv','bay','mun']],
  ['Lisandro Martínez','lisandro martinez',['aja','mun']],
  ['Donny van de Beek','van de beek',['aja','mun']],
  ['Edinson Cavani','cavani',['nap','psg','mun','val']],
  ['Ezequiel Lavezzi','lavezzi',['nap','psg']],
  ['Thiago Silva','thiago silva',['mil','psg','che']],
  ['Gianluigi Donnarumma','donnarumma',['mil','psg']],
  ['Kylian Mbappé','mbappe',['psg','rma']],
  ['Keylor Navas','navas',['rma','psg']],
  ['Sergio Ramos','sergio ramos',['rma','psg']],
  ['Pablo Sarabia','sarabia',['rma','psg']],
  ['David Alaba','alaba',['bay','rma']],
  ['Fábio Coentrão','coentrao',['ben','rma']],
  ['Renato Sanches','renato sanches',['ben','bay','psg']],
  ['João Félix','joao felix',['ben','atm','che','bar','mil']],
  ['Antoine Griezmann','griezmann',['atm','bar']],
  ['Luis Suárez','luis suarez',['aja','liv','bar','atm']],
  ['David Villa','david villa',['val','bar','atm']],
  ['Jordi Alba','jordi alba',['val','bar']],
  ['Javier Mascherano','mascherano',['liv','bar']],
  ['Pepe Reina','pepe reina',['bar','liv','nap','bay','mil']],
  ['Jasper Cillessen','cillessen',['aja','bar','val']],
  ['Frenkie de Jong','frenkie de jong',['aja','bar']],
  ['Sergiño Dest','dest',['aja','bar','mil']],
  ['Patrick Kluivert','kluivert',['aja','mil','bar','val']],
  ['Michael Laudrup','michael laudrup',['juv','bar','rma','aja']],
  ['Luis Enrique','luis enrique',['rma','bar']],
  ['Javier Saviola','saviola',['bar','rma','ben']],
  ['Isco','isco',['val','rma']],
  ['Raúl Albiol','albiol',['val','rma','nap']],
  ['José Callejón','callejon',['rma','nap']],
];
export const crossingPlayers: Player[] = [...practiceFootballers,...extra.filter(([, ,teams])=>teams.length>=2)
  .map(([name,alias,teams])=>({name,aliases:[alias],clubs:teams}))];

export function playerMatches(player: Player, input: string) {
  const guess = normalize(input);
  return guess.length > 0 && [player.name,...player.aliases].some((name)=>normalize(name)===guess);
}

const key=(a: ClubId,z: ClubId)=>[a,z].sort().join(':');
const legacyPlayers = [...footballers,...crossingPlayers.slice(practiceFootballers.length)];
function buildPairs(roster: Player[]) {
  const pairs = new Map<string, Player[]>();
  for (const player of roster) {
    player.clubs.forEach((a,i)=>player.clubs.slice(i+1).forEach((z)=>{
      const id=key(a,z);
      const list=pairs.get(id)??[];
      list.push(player);
      pairs.set(id,list);
    }));
  }
  return pairs;
}
const pairs = buildPairs(crossingPlayers);
const dailyPairs = buildPairs(legacyPlayers);
export const playersFor = ([a,z]: ClubPair,daily=false) => (daily?dailyPairs:pairs).get(key(a,z)) ?? [];

export function solveCrossing(cells: readonly ClubPair[], fixed: Record<number, Player> = {},daily=false) {
  const used=new Set(Object.values(fixed).map((p)=>p.name));
  const solution={...fixed};
  const pending=cells.map((pair,index)=>({list:playersFor(pair,daily),index}))
    .filter(({index})=>!fixed[index]).sort((a,z)=>a.list.length-z.list.length);
  function assign(at: number): boolean {
    if(at===pending.length)return true;
    const {list,index}=pending[at];
    for (const player of list) {
      if(used.has(player.name))continue;
      used.add(player.name);
      solution[index]=player;
      if(assign(at+1))return true;
      delete solution[index];
      used.delete(player.name);
    }
    return false;
  }
  return assign(0) ? solution : undefined;
}

const clubIds=Object.keys(clubs) as ClubId[];
const dailyClubIds=clubIds.filter((id)=>legacyPlayers.some((player)=>player.clubs.includes(id)));
const combinations=(items: ClubId[], size: number): ClubId[][] => size===0?[[]]:
  items.flatMap((item,index)=>combinations(items.slice(index+1),size-1).map((tail)=>[item,...tail]));

const layouts = new Map<string, {rows:ClubId[];cols:ClubId[]}[]>();
export function crossingBoard(seed: number, size: 2 | 3,daily=false) {
  const layoutKey=size+(daily?':daily':':practice');
  let options=layouts.get(layoutKey);
  if (!options) {
    options=[];
    const eligible=daily ? dailyClubIds : clubIds;
    for (const rows of combinations(eligible,size)) {
      const compatible=eligible.filter((club)=>!rows.includes(club)&&rows.every((row)=>playersFor([row,club],daily).length));
      for (const cols of combinations(compatible,size)) {
        if(rows.join()>=cols.join())continue;
        const cells=rows.flatMap((row)=>cols.map((col)=>[row,col] as const));
        if(solveCrossing(cells,{},daily))options.push({rows,cols});
      }
    }
    layouts.set(layoutKey,options);
  }
  const rng=random(Math.imul(seed,1597334677));
  const chosen=options[Math.floor(rng()*options.length)];
  const [a,z]=rng()<.5?[chosen.rows,chosen.cols]:[chosen.cols,chosen.rows];
  const rows=shuffled(a,rng),cols=shuffled(z,rng);
  return {rows,cols,cells:rows.flatMap((row)=>cols.map((col)=>[row,col] as const))};
}
