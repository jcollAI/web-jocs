export const UTC_DAY = 86_400_000;
export const utcDate = (time = Date.now()) => new Date(time).toISOString().slice(0, 10);
export const dayNumber = (date: string) => Math.floor(Date.parse(date + 'T00:00:00.000Z') / UTC_DAY);
export const nextReset = (time: number) => (Math.floor(time / UTC_DAY) + 1) * UTC_DAY;
export const modulo = (index: number, length: number) => (index % length + length) % length;

export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const output = [...items];
  for (let index = output.length - 1; index > 0; index--) {
    const other = Math.floor(rng() * (index + 1));
    [output[index], output[other]] = [output[other], output[index]];
  }
  return output;
}

export function normalize(text: string) {
  return text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9\s-]/g, '').replace(/[-\s]+/g, ' ');
}
