import { clubs } from '@/lib/games/football';

const teamColors: Record<string,string> = {
  BAR:'#bf285d', RMA:'#4350a5', JUV:'#454658', INT:'#184dbe', MIL:'#ce373f', MUN:'#c93744', PSG:'#2e4498',
  ARS:'#cc3248', LIV:'#b92544', CHE:'#1d52d5', BAY:'#e02954', AJA:'#ad3f57', NAP:'#176a98', MCI:'#197799',
  ATM:'#9a326b', DOR:'#87610f', VAL:'#a75718', BEN:'#a62b46',
};
const aliases: Record<string,string> = {
  inter:'INT', mun:'MUN', nap:'NAP', man:'MCI', dor:'DOR', aja:'AJA', 'inter miami':'MIA',
  'sporting cp':'SCP', 'la galaxy':'LAG', 'cruzeiro':'CRU', 'psv':'PSV',
};
const colors=['#465ab1','#2d7773','#973a6b','#9d533b','#36738a','#6d479a'];

export function ClubBadge({ name }: { name:string }) {
  const key=(Object.entries(clubs).find(([,label])=>label===name)?.[0] ?? name).toLowerCase();
  const initials=aliases[key] ?? (key.length===3 ? key : name.replace(/^(FC|AC|CF)\s+/i,'').slice(0,3)).toUpperCase();
  const hash=[...name].reduce((total,char)=>(total*31+char.charCodeAt(0))>>>0,0);
  return <span className="club-badge" role="img" aria-label={name}
    style={{'--club-color':teamColors[initials]??colors[hash%colors.length]} as React.CSSProperties}><b aria-hidden="true">{initials}</b></span>;
}

export function RouteBadges({ route, label }: { route: string[]; label:string }) {
  return <ol className="route-badges" aria-label={label}>{route.flatMap((club)=>{
    const loans=/^(.*?) \(loans? to (.*?)\)$/.exec(club);
    return loans?[loans[1],...loans[2].split(/, | and /)]:[club.replace(/ \(loan\)$/,'')];
  }).map((club,index)=><li key={index} data-club-badge><ClubBadge name={club}/></li>)}</ol>;
}
