'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { dayNumber, utcDate } from './games/random';
import { applyProgressOperation, type PlayerProgress, type PlayerProgressOperation, type Result } from './progress';

export type {Difficulty,Result} from './progress';
export type ArcadeState = PlayerProgress & {
  theme: 'light' | 'dark';
  consent: { analytics: boolean; advertising: boolean } | null;
  signedIn?: boolean;
  sync?: 'saved'|'saving'|'retry';
};
export const emptyState: ArcadeState = { favorites: [], recent: [], visited: [], results: [], theme: 'dark', consent: null };
const key = 'kivorra.player.v1';
const emptySnapshot = JSON.stringify(emptyState);
const progressEndpoint='/api/account/progress';
const sessionSignal='kivorra.account.changed';
export function announceArcadeSession(signedIn:boolean){
  // Notify sibling tabs without persisting user data.
  try {window.localStorage.setItem(sessionSignal,(signedIn?'signed-in:':'guest:')+Date.now());} catch {}
}
export function listenForArcadeSession(event:StorageEvent){
  if(event.key!==sessionSignal)return;
  if(event.newValue?.startsWith('guest:'))forgetArcadeAccount();
  void refreshArcadeAccount();
}
let sessionSnapshot = emptySnapshot;
let account:{id:string;progress:PlayerProgress;pending:PlayerProgressOperation[];failures:number;writing:boolean}|undefined;
let accountSnapshot:string|undefined;
let requestVersion=0;
let savedRevision=0;
let reading:Promise<void>|undefined;
const afterIdentity: (()=>void)[]=[];
let retryTimer:ReturnType<typeof setTimeout>|undefined;

function guestSnapshot() {
  try {
    return window.localStorage.getItem(key) ?? sessionSnapshot;
  } catch {
    return sessionSnapshot;
  }
}
function snapshot(){
  return accountSnapshot??guestSnapshot();
}
function parse(value: string): ArcadeState {
  try {
    const data = JSON.parse(value) as Partial<ArcadeState>;
    return { ...emptyState, ...data };
  } catch {
    return emptyState;
  }
}
const serverSnapshot = () => emptySnapshot;
function notify(){window.dispatchEvent(new Event('arcade-state'));}
function publish(){
  if(!account){accountSnapshot=undefined;notify();return;}
  const local=parse(guestSnapshot());
  const previous=accountSnapshot;
  accountSnapshot=JSON.stringify({...account.progress,theme:local.theme,consent:local.consent,signedIn:true,
    sync:account.pending.length?(account.failures?'retry':'saving'):'saved'});
  if(previous!==accountSnapshot)notify();
}
function subscribe(listener: () => void) {
  const localChange=(event:StorageEvent)=>{
    if(event.key!==key&&event.key!==null)return;
    if(account)publish();
    listener();
  };
  window.addEventListener('storage', localChange);
  window.addEventListener('arcade-state', listener);
  return () => {
    window.removeEventListener('storage', localChange);
    window.removeEventListener('arcade-state', listener);
  };
}
export function useArcade() {
  const value = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return useMemo(() => parse(value), [value]);
}
export function useGuestArcade(){
  const value=useSyncExternalStore(subscribe,guestSnapshot,serverSnapshot);
  return useMemo(()=>parse(value),[value]);
}
export function updateArcade(update: (state: ArcadeState) => ArcadeState) {
  const next = update(parse(guestSnapshot()));
  sessionSnapshot = JSON.stringify(next);
  try {
    window.localStorage.setItem(key, sessionSnapshot);
  } catch { /* Keep the current tab usable when storage is unavailable. */ }
  publish();
}

export function forgetArcadeAccount(){
  ++requestVersion;
  account=undefined;
  clearTimeout(retryTimer);retryTimer=undefined;
  publish();
}

export function refreshArcadeAccount(){
  const request=readArcadeAccount();
  reading=request;
  void request.finally(()=>{
    if(reading!==request)return;
    reading=undefined;
    afterIdentity.splice(0).forEach((operation)=>operation());
  });
  return request;
}
async function readArcadeAccount(){
  const requested=++requestVersion;
  const beforeWrite=savedRevision;
  try {
    const response=await fetch(progressEndpoint,{cache:'no-store'});
    if(requested!==requestVersion)return;
    if(response.status===401){forgetArcadeAccount();return;}
    if(!response.ok)return;
    const {account:id,progress}=await response.json() as {account:string;progress:PlayerProgress};
    if(requested!==requestVersion||!id||!progress)return;
    if(account?.id===id){
      // A stale read must never overwrite an operation just accepted by the server.
      if(beforeWrite!==savedRevision)return;
      account.progress=account.pending.reduce(applyProgressOperation,progress);
    }else{
      clearTimeout(retryTimer);retryTimer=undefined;
      account={id,progress,pending:[],failures:0,writing:false};
    }
    publish();
    void flushArcadeAccount();
  } catch { /* Network failure does not expose a different account or overwrite local progress. */ }
}

export async function flushArcadeAccount(){
  const active=account;
  if(!active||active.writing||!active.pending.length)return;
  clearTimeout(retryTimer);retryTimer=undefined;
  active.writing=true;
  try {
    while(account===active&&active.pending.length){
      const response=await fetch(progressEndpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({account:active.id,...active.pending[0]}),keepalive:true,
      });
      if(account!==active)return;
      if(response.status===401||response.status===409){forgetArcadeAccount();void refreshArcadeAccount();return;}
      if(!response.ok)throw new Error('Progress not saved');
      ++savedRevision;
      active.failures=0;
      active.pending.shift();
      publish();
    }
  } catch {
    if(account!==active)return;
    active.failures+=1;
    publish();
    retryTimer=setTimeout(()=>void flushArcadeAccount(),Math.min(30000,1000*2**Math.min(active.failures,5)));
  } finally {active.writing=false;}
}

function updateProgress(prepare:()=>PlayerProgressOperation){
  if(!account&&reading){
    // Early clicks on a freshly loaded page belong to the active account when
    // authentication resolves, not to whichever guest data is on this device.
    afterIdentity.push(()=>updateProgress(prepare));
    return;
  }
  const operation=prepare();
  if(!account){updateArcade((state)=>applyProgressOperation(state,operation));return;}
  account.progress=applyProgressOperation(account.progress,operation);
  account.pending.push(operation);
  publish();
  void flushArcadeAccount();
}
export function toggleFavorite(game:string){
  updateProgress(()=>{
    const progress=account?.progress??parse(guestSnapshot());
    return {action:'favorite',game,saved:!progress.favorites.includes(game)};
  });
}
export function visitGame(game: string) {
  const time=Date.now();
  updateProgress(()=>({action:'visit',game,time}));
}
export function addResult(result: Result) {
  updateProgress(()=>({action:'result',result}));
}
export function streaks(results: readonly Result[], today = utcDate(), knownDays?:readonly string[]) {
  const days = [...new Set((knownDays??results.flatMap((result)=>result.day?[result.day]:[])).map(dayNumber))].sort((a,b)=>a-b);
  let run = 0;
  let best = 0;
  let previous = -Infinity;
  for (const day of days) {
    run = day === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { best, current: previous >= dayNumber(today) - 1 ? run : 0 };
}
