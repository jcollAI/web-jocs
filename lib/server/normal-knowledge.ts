import { games } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import type { NormalAction } from '@/lib/games/normal-rank';
import { practiceCountries } from '@/lib/games/geography';
import { comparisons, questions, timelines, written } from '@/lib/games/questions';
import { footballPeriodLabels, footballStatLabels, footballStats } from '@/lib/games/football-stats';
import { modulo, normalize, random, shuffled } from '@/lib/games/random';

const rounds = 5; // standard, default GameHost run
const next = (action: NormalAction) => action.kind === 'next' && action.value === undefined;
const validChoice = (value: unknown, length: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < length;

export function verifyNormalKnowledge(
  gameId: string,
  seed: number,
  _locale: Locale,
  actions: readonly NormalAction[],
): { score: number; correct?: number } | null {
  const engine = games.find(game => game.id === gameId)?.engine;
  let correct = 0, index = 0;
  if (engine === 'quiz') {
    const list = questions(gameId, random(seed), rounds, undefined, 'standard', [], 'all');
    let lifeline = false, picked = false, removed = -1;
    for (const {kind,value} of actions) {
      const question = list[index];
      if (!question) return null;
      if (kind === 'lifeline' && value === undefined && gameId === 'knowledge-battle' && !lifeline && !picked) {
        lifeline = true;
        removed = question.choices.findIndex((_, i) => i !== question.correct);
      } else if (kind === 'answer' && !picked && validChoice(value, question.choices.length) && value !== removed) {
        picked = true;
        if (value === question.correct) correct++;
      } else if (kind === 'next' && value === undefined && picked) {
        index++;
        picked = false;
        removed = -1;
      } else return null;
    }
    return index === list.length ? { score: correct * 100, correct } : null;
  }

  if (engine === 'written') {
    const list = written(gameId, random(seed), rounds, undefined, 'all');
    let tries = 0, hints = 0, closed = false, score = 0;
    for (const action of actions) {
      const question = list[index];
      if (!question) return null;
      const {kind,value} = action;
      if (next(action) && closed) {
        index++;
        tries = hints = 0;
        closed = false;
      } else if (kind === 'hint' && value === undefined && !closed && hints < question.hints.length) {
        hints++;
      } else if (kind === 'reveal' && value === undefined && !closed) {
        closed = true;
      } else if (kind === 'answer' && !closed && typeof value === 'string' && value.length <= 90 && value.trim()) {
        const guess = normalize(value);
        if ([...Object.values(question.answer), ...question.aliases].some(alias => normalize(alias) === guess)) {
          correct++;
          score += Math.max(20, 100 - hints * 20 - tries * 15);
          closed = true;
        } else {
          tries++;
          closed = tries === 3;
        }
      } else return null;
    }
    return index === list.length ? { score, correct } : null;
  }

  if (engine === 'compare') {
    let stat: keyof typeof footballStatLabels = 'all';
    let period: keyof typeof footballPeriodLabels = 'all';
    let list = comparisons(gameId, random(seed), rounds + 2, { stat, period }, 'all');
    let picked = false;
    for (const action of actions) {
      const item = list[index];
      const {kind,value} = action;
      if (!item) return null;
      if (gameId === 'football-higher-lower' && index === 0 && !picked && typeof value === 'string' && (kind === 'stat' || kind === 'period')) {
        if (kind === 'stat') {
          if (value !== 'all' && !footballStats.some(set => set.stat === value)) return null;
          stat = value as typeof stat;
          period = 'all';
        } else {
          if (value !== 'all' && !footballStats.some(set => set.period === value && (stat === 'all' || set.stat === stat))) return null;
          period = value as typeof period;
        }
        list = comparisons(gameId, random(seed), rounds + 2, { stat, period }, 'all');
      } else if (kind === 'compare' && typeof value === 'boolean' && !picked) {
        picked = true;
        if (value === (item.z > item.a)) correct++;
      } else if (next(action) && picked) {
        picked = false;
        index++;
      } else return null;
    }
    return list.length && index === list.length ? { score: correct * 100, correct } : null;
  }

  if (engine === 'order') {
    const list = shuffled(timelines[modulo(seed, timelines.length)], random(seed)).slice(0, rounds);
    const order = actions[0]?.value;
    if (actions.length !== 2 || actions[0].kind !== 'order' || !next(actions[1]) || !Array.isArray(order) ||
      order.length !== list.length || new Set(order).size !== list.length) return null;
    const solution = [...list].sort((a, z) => a.year - z.year);
    for (const [position, value] of order.entries()) {
      if (!validChoice(value, list.length)) return null;
      if (list[value] === solution[position]) correct++;
    }
    return { score: correct * 100, correct };
  }

  if (engine === 'map') {
    const rng = random(seed);
    const list = shuffled(practiceCountries, rng).slice(0, rounds).map(country => ({
      country, options: shuffled([country, ...shuffled(practiceCountries.filter(entry => entry !== country), rng).slice(0, 3)], rng),
    }));
    let picked = false;
    for (const action of actions) {
      const round = list[index];
      if (!round) return null;
      if (action.kind === 'answer' && !picked && round.options.some(option => option.iso === action.value)) {
        picked = true;
        if (action.value === round.country.iso) correct++;
      } else if (next(action) && picked) {
        index++;
        picked = false;
      } else return null;
    }
    return index === list.length ? { score: correct * 100, correct } : null;
  }
  return null;
}
