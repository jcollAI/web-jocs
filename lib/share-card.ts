import { brand } from './brand';
import { say, type Locale } from './i18n';

export async function saveResultCard(locale:Locale,title:string,score:number,day?:string) {
  const canvas=document.createElement('canvas');
  canvas.width=1200;
  canvas.height=630;
  const ctx=canvas.getContext('2d');
  if(!ctx)return false;
  const gradient=ctx.createLinearGradient(0,0,1200,630);
  gradient.addColorStop(0,'#141127');
  gradient.addColorStop(1,'#352261');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,1200,630);
  ctx.strokeStyle='#8a67d4';
  ctx.lineWidth=4;
  ctx.strokeRect(35,35,1130,560);
  ctx.fillStyle='#d3bcff';
  ctx.font='bold 40px system-ui';
  ctx.fillText(brand.name+'.',85,125);
  ctx.fillStyle='#fff';
  ctx.font='bold 64px system-ui';
  ctx.fillText(title,85,250,1010);
  ctx.fillStyle='#c6acff';
  ctx.font='bold 116px system-ui';
  ctx.fillText(String(score),85,401,950);
  ctx.fillStyle='#f0e8ff';
  ctx.font='36px system-ui';
  ctx.fillText(say(locale,'Points','Puntos')+(day?' · '+day:''),85,475);
  const blob=await new Promise<Blob|null>((resolve)=>canvas.toBlob(resolve,'image/png'));
  if(!blob)return false;
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download='kivorra-result.png';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  return true;
}
