import { bilingual as b, type Text } from '@/lib/i18n';
import { timelines, written } from '@/lib/games/questions';
import { normalize, shuffled } from '@/lib/games/random';

type Base={id:string;prompt:Text;correctAnswer:Text;explanation:Text};
export type VerifiedKnowledgeQuestion=(Base&{input:'written';accepted:string[]})|
  (Base&{input:'order';entries:Text[];correctOrder:number[]});

const orderPrompt=b('Put these events in order, earliest to latest.','Ordena estos acontecimientos del más antiguo al más reciente.');

export function verifiedKnowledgeQuestions(gameId:string,setRng:()=>number,orderRng:()=>number,count:number):VerifiedKnowledgeQuestion[]|undefined {
  if(gameId==='guess-the-player'||gameId==='movie-detective'){
    return written(gameId,setRng,count).map((question,index)=>{
      const clues=question.initialClues??[question.prompt];
      const task=gameId==='guess-the-player'?b('Name the footballer','Identifica al futbolista'):b('Name the film','Identifica la película');
      return {id:gameId+'-written-'+index,input:'written',
        prompt:b(task.en+' · '+clues.map((clue)=>clue.en).join(' · '),task.es+' · '+clues.map((clue)=>clue.es).join(' · ')),
        accepted:[...new Set([...Object.values(question.answer),...question.aliases].map(normalize).filter(Boolean))],
        correctAnswer:question.answer,explanation:question.hints[0]??question.answer};
    });
  }
  if(gameId!=='timeline')return undefined;
  const sets=timelines.flatMap((theme,themeIndex)=>
    theme.flatMap((_,excludedA)=>theme.slice(excludedA+1).map((_,offset)=>{
      const excludedB=excludedA+1+offset;
      return {id:'timeline-'+themeIndex+'-'+excludedA+'-'+excludedB,events:theme.filter((_,index)=>index!==excludedA&&index!==excludedB)};
    })));
  return shuffled(sets,setRng).slice(0,count).map(({id,events})=>{
    const initial=shuffled(events,orderRng);
    // Every player sees a genuine ordering task, even if a shuffle returns chronological order.
    const alreadyOrdered=initial.every(({year},index)=>index===0||year>initial[index-1].year);
    const clues=alreadyOrdered?[...initial.slice(1),initial[0]]:initial;
    const correctOrder=clues.map((_,index)=>index).sort((a,z)=>clues[a].year-clues[z].year);
    const solution=correctOrder.map((index)=>clues[index]);
    return {id,input:'order',prompt:orderPrompt,entries:clues.map((clue)=>clue.name),correctOrder,
      correctAnswer:b(solution.map((event)=>event.name.en).join(' → '),solution.map((event)=>event.name.es).join(' → ')),
      explanation:b(solution.map((event)=>event.year).join(' → '),solution.map((event)=>event.year).join(' → '))};
  });
}
