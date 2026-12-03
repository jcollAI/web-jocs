import type { Game } from '../../lib/catalog';

type Scene = readonly [background: string, light: string, accent: string, illustration: string];

const dark = '#11172e';
const paper = '#fff2d6';
const box = (x:number,y:number,w:number,h:number,fill:string,r=8) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x:number,y:number,r:number,fill:string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d:string,fill:string,stroke='none',w=1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const g = (markup:string,transform:string) => `<g transform="${transform}">${markup}</g>`;
const letters = (x:number,y:number,t:string,size=36,fill=dark) =>
  `<text x="${x}" y="${y}" fill="${fill}" text-anchor="middle" font-family="DejaVu Sans,sans-serif" font-weight="bold" font-size="${size}">${t}</text>`;
const range = (n:number, render:(i:number)=>string) => Array.from({length:n},(_,i)=>render(i)).join('');
const ring = (x:number,y:number,r:number,c:string,w=2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const tile = (x:number,y:number,c:string,t='',s=57) => box(x+3,y+6,s,s,dark)+box(x,y,s,s,c)+box(x+8,y+7,s-16,3,'#ffffff50',2)+(t?letters(x+s/2,y+s*.68,t,s*.49):'');
const tiles = (arr:readonly (readonly [number,number,string,string?])[],s=57) => arr.map(([x,y,c,t])=>tile(x,y,c,t,s)).join('');
const zigzag = (d:string,c:string,w=7) => path(d,'none',c,w);
const ball = (x:number,y:number,r:number) => g(dot(0,0,46,paper)+path('M0-15 17-3 10 17-10 17-17-3Z',dark)+zigzag('M0-15V-44M17-3l24-12M10 17l15 21M-10 17l-15 21M-17-3l-24-12',dark,4),`translate(${x} ${y}) scale(${r/46})`);
const pitch = (c:string) => box(103,46,338,217,dark,15)+box(95,36,338,217,c,15)+path('M111 53H416V237H111ZM263 53V237M111 99h55v92h-55M416 99h-55v92h55','none',paper,3)+ring(263,144,36,paper,3);
const globe = (land:string,water:string) => dot(269,146,101,dark)+dot(260,138,99,water)+path('M190 70q21-24 64-29l28 30-45 21 9 23-38 23-16 36-22-20q-7-42 20-84ZM313 54q44 28 45 68l-30 2-17 26-23 4-17-27 21-24-12-20ZM308 162l40 6q-15 44-62 60l-3-33Z',land)+path('M166 138h188M181 98h158M184 177h153M260 39q-47 99 0 198M260 39q47 99 0 198','none','#15172e45',2);
const pin = (x:number,y:number,c:string) => g(path('M0 26Q-26 0-23-15A24 24 0 1 1 23-15Q26 0 0 26Z',c)+dot(0,-12,8,dark),`translate(${x} ${y})`);
const country = 'M149 98 170 76 213 73 224 54 267 63 292 55 317 77 342 83 347 108 382 127 371 145 381 167 352 176 343 211 303 209 281 237 250 227 221 234 214 210 182 194 176 168 148 154 158 130 134 121Z';
const card = (x:number,y:number,w:number,h:number,angle:number,c:string,inside:string) =>
  g(box(5,8,w,h,dark,10)+box(0,0,w,h,c,10)+inside,`translate(${x} ${y}) rotate(${angle} ${w/2} ${h/2})`);
const flag = (x:number,y:number,angle:number,kind:number) => g(
  zigzag('M0 0V124',paper,7)+box(2,2,106,65,['#e9b64d','#f0718e','#61ccaa'][kind],3)+
  (kind===0 ? box(2,26,106,18,'#252864',0)+dot(55,35,13,paper)
  :kind===1?box(37,2,36,65,paper,0)+path('M55 18 68 35 55 52 42 35Z','#252864')
  :path('M2 2 61 34 2 67Z',dark)+box(65,12,32,8,paper,2)+box(65,48,32,8,paper,2)),
  `translate(${x} ${y}) rotate(${angle})`);
const star = (x:number,y:number,r:number,c:string) =>
  g(path('M0-18 4-5 18 0 4 5 0 18-4 5-18 0-4-5Z',c),`translate(${x} ${y}) scale(${r/18})`);
const gem = (x:number,y:number,c:string) => g(path('M-25-10-12-25H12L25-10 0 25Z',c)+zigzag('M-25-10h50M-12-25 0 25 12-25',paper,2),`translate(${x} ${y})`);
const blocks = (x:number,y:number,c:string,shape:readonly (readonly [number,number])[]) =>
  shape.map(([a,b])=>tile(x+a*38,y+b*38,c,'',35)).join('');
const person = (x:number,y:number,c:string,s=1) => g(path('M-43 35q2-36 43-37 41 1 43 37Z',c)+dot(0,-22,19,c),`translate(${x} ${y}) scale(${s})`);
const arrow = (x:number,y:number,c:string,angle:number=0) => g(path('M-35-10H4V-26L36 0 4 26V10H-35Z',c),`translate(${x} ${y}) rotate(${angle})`);

export const scenes = {
  'football-journey':['#103949','#7af2c9','#fac568',zigzag('M120 210Q226 112 432 178','#79d4bb',5)+range(3,i=>g(path('M-42-49H42V4Q38 37 0 58-38 37-42 4Z', ['#8cdda9','#ffda8b','#82d3d4'][i],paper,3)+(i===0?star(0,0,20,'#225a65'):i===1?ball(0,0,23):zigzag('M-17 4-5-8 7 4 19-8','#225a65',6)),`translate(${155+106*i} ${i===1?104:144}) rotate(${(i-1)*13})`))+arrow(411,185,'#c5edb6',18)],
  'starting-eleven':['#192a52','#e8f780','#a7b9ff',pitch('#235d6a')+[[154,144],[213,87],[213,144],[213,202],[279,77],[279,122],[279,165],[279,211],[351,94],[369,145],[351,199]].map(([x,y],i)=>dot(x,y,11,i===10?'#fff189':'#caee9d')+dot(x,y,3,'#224c54')).join('')],
  'football-grid':['#49324a','#ffc678','#85eaca',range(9,i=>{const x=150+i%3*70,y=43+Math.floor(i/3)*68;return tile(x,y,['#508e9a','#91dcc5','#ffca72'][i%3],'',60)+(i%2===0?ball(x+30,y+30,17):star(x+30,y+30,11,paper));})+ball(373,212,33)],
  'football-higher-lower':['#222852','#99d4ff','#f2a4d6',card(132,70,133,156,-12,'#8fd2ff',arrow(67,58,'#262d58',-90)+ball(67,105,24))+card(285,57,133,156,12,'#f3afd8',arrow(67,58,'#53294c',90)+ball(67,105,24))],
  'guess-the-player':['#34305b','#ccf294','#bea7ff',path('M163 43H353V138Q349 204 258 243 167 204 163 138Z','#bd9bee')+path('M177 56H339V137Q335 195 258 229 181 195 177 137Z','#2e2852')+person(258,143,'#cfb9ff',1.25)+dot(345,184,32,'#d7f695')+letters(345,194,'?',31)],
  'flag-master':['#482a4a','#ffb478','#96e2dc',flag(163,78,-16,0)+flag(267,56,1,1)+flag(377,98,15,2)+path('M129 228Q277 180 419 238','none','#f8c883',3)],
  'country-shape':['#10374e','#7df0ed','#f9d983',g(path(country,'#82e1dd')+zigzag('M155 134Q238 104 354 165M183 79Q266 148 281 231M225 59Q290 118 380 141','#21698c',4),'rotate(-7 260 137)')+path('M150 80h-18v27m235-49h23v26m-27 153h25v-24m-235 23h-26v-23','none','#f8dda2',4)],
  'capital-challenge':['#463154','#ffc990','#aaa8ff',path('M124 66 217 49 308 76 405 52V211L308 235 217 209 124 231Z','#b7abfb')+path('M217 49v160l91 26V76Z','#8473cd')+zigzag('M137 177 179 143 219 152 249 119 286 138 320 107 392 134','#e8dfff',5)+pin(303,119,'#ffb787')+pin(185,162,'#fff0c7')],
  'map-finder':['#1b4754','#a7e8ce','#ffbd8b',globe('#9be8bb','#64adc9')+ring(296,114,52,paper,7)+zigzag('M333 151l48 48',paper,15)+pin(299,118,'#fbb580')],
  'population-battle':['#242c59','#94e8fd','#ffa08f',g(globe('#a9ebbf','#7996ef'),'translate(30 12) scale(.74)')+range(5,i=>box(272+i*28,225-i*26,19,25+i*26,i%2?'#ff9b94':'#f8cea4',4))+zigzag('M272 252h137',paper,3)],
  'daily-word':['#4f2854','#ffadd7','#a5dabb',range(15,i=>{const col=i%5,row=Math.floor(i/5);return tile(135+col*52,63+row*57,['#875680',['#ffd3e6','#a8e7c2','#ffd3e6','#ffd387','#a8e7c2'][col],'#b67a9f'][row],row===1?'PLANT'[col]:'',46);})],
  'hangman':['#3b2b58','#fadd92','#eea6bb',ring(265,129,69,'#e1a56d',2)+path('M235 70h58l16 30h-91ZM218 167h91l-16 20h-57Z','#d799ac')+box(224,98,80,74,'#fac98c',12)+path('M264 156q-29 0-19-24 3-7 11-16-2 14 6 13 9-6 10-19 24 31 6 43-6 4-14 3Z',paper)+ring(264,63,12,'#ffc794',4)+tiles([[192,211,'#f9d978','A'],[241,211,'#f3b2d8','?'],[290,211,'#efcae1','']],42)+star(179,126,17,'#ffe8b5')+star(351,95,21,'#ffd3a0')],
  'word-search':['#522f4b','#ffb8a6','#a5e8cd',box(150,44,246,211,'#ead3da',13)+g(box(0,-19,242,38,'#f49d9f',17),'translate(173 86) rotate(34)')+range(30,i=>letters(170+i%6*41,79+Math.floor(i/6)*40,'RPYDHIEQWHOAZXRQLPNDSYCATHLMEVK'[i],21))],
  'crossword-challenge':['#2d305b','#b9b9ff','#fdcf8f',tiles([[161,99,'#ccbbfa','A'],[217,99,paper,'R'],[273,99,paper,'C'],[329,99,paper,'S'],[217,43,'#aab0ff','G'],[217,155,'#e4dcff','I'],[217,211,'#e4dcff','D'],[329,155,'#fed79b','O'],[329,211,'#fed79b','L']],50)],
  'seven-letters':['#482b54','#f4acdf','#bcf39a',range(7,i=>{const a=i*Math.PI/3;return i===6?dot(264,146,33,'#f9d68b')+letters(264,158,'E',31):g(path('M-33-19 0-38 33-19V19L0 38-33 19Z',i%2?'#dfb5f9':'#f6b0d7')+letters(0,11,'PLNART'[i],31),`translate(${264+Math.cos(a)*86} ${146+Math.sin(a)*86})`);})],
  'true-or-false':['#62334a','#f7a58d','#ade9b6',card(132,71,128,153,-13,'#b4e8bd',zigzag('M32 80 54 101 95 52','#214b48',14))+card(282,64,128,153,13,'#f5a2a3',zigzag('M40 54 88 100M88 54 40 100','#642946',12))],
  'knowledge-battle':['#642e45','#ffb38b','#f3a5db',path('M100 141 187 107 151 68 220 89 215 26 272 89 332 34 330 96 432 80 374 129 446 165 366 178 395 234 312 216 284 267 236 218 159 255 170 199 92 195 144 162Z','#a14554')+card(144,64,178,158,-8,'#ffc8b0',letters(45,65,'?',49,'#6d354f')+range(3,i=>box(26,79+i*20,112,12,i===1?'#dd99bd':'#f1aeaa',5)))+path('M348 57 275 153H324L304 232 397 119H346Z','#ffc77f')+zigzag('M347 73 288 148h34',paper,3)],
  'higher-or-lower':['#194251','#a3eec2','#ffbd84',g(box(0,0,249,178,'#22576e',16)+range(5,i=>box(21+i*44,137-i*24,25,26+i*24,(i===4?'#fbcac6':'#b8e3ac'),4))+zigzag('M23 118 72 87 121 97 164 54 214 23',paper,5),'translate(147 61) rotate(-5)')+arrow(369,70,'#ffd7a4',-48)],
  timeline:['#522f48','#ffc78e','#e8b6ee',zigzag('M113 192Q215 211 270 145T422 81','#f5bc8d',5)+card(140,67,81,91,-12,'#efbd9a',zigzag('M16 66h48M27 58V32h25v26M23 32l17-14 17 14','#713f4a',4))+card(238,105,81,91,9,'#e8b5dc',ring(41,43,20,'#673253',4)+zigzag('M41 28v16l11 6','#673253',4))+card(339,130,81,91,-3,'#cfb5f0',path('M18 65 43 26 52 45 66 58 47 61 28 76Z','#64477d'))],
  'movie-detective':['#40284b','#ff9cb0','#b9b0f2',card(155,76,203,142,-9,'#bca9eb',box(10,26,183,91,'#50365b',7)+range(7,i=>box(13+i*27,8,15,10,paper,2)+box(13+i*27,124,15,10,paper,2))+path('M85 44 131 71 85 98Z','#ffc1c8'))+ring(344,169,44,'#ffd2a8',10)+dot(344,169,38,'#ffc8df35')+zigzag('M376 201l43 42','#ffd2a8',13)],
  sudoku:['#55412c','#ffc488','#f1e7a9',box(154,44,217,217,dark,12)+box(148,37,217,217,'#f1ce96',12)+range(8,i=>zigzag(`M${157+i*24} 48v194M158 ${48+i*24}h194`,'#9b7955',i%3===0?3:1))+box(229,120,23,23,'#7bc6bd',2)+[ [177,67,'3'],[273,67,'8'],[200,140,'1'],[241,139,'5'],[320,162,'9'],[174,208,'4'],[295,232,'6'] ].map(([x,y,t])=>letters(Number(x),Number(y),String(t),18)).join('')],
  'number-merge':['#404a30','#e6e589','#a2e8b3',tiles([[157,66,'#b5e3a9','2'],[230,66,'#b5e3a9','2'],[307,66,'#dcdf8e','4'],[157,139,'#f9d290','8'],[230,139,'#aee1cd','4'],[307,139,'#ffd28b','16']],65)+arrow(280,226,'#ffcf89')],
  'memory-match':['#382f58','#ffc997','#b6c3fd',card(137,75,105,147,-11,'#fac493',gem(53,72,'#b8677e'))+card(236,51,105,147,4,'#aaa9eb',box(12,13,81,119,'#7569b0',6)+star(53,72,25,'#eee0fb'))+card(330,103,105,147,11,'#fac493',gem(53,72,'#b8677e'))],
  'number-sequence':['#57384f','#ffc081','#ddb5ff',zigzag('M132 190q108-120 295-73','#ba779a',5)+tiles([[131,155,'#e5b3e4','2'],[197,125,'#efbddb','4'],[265,102,'#fac69e','8'],[333,87,'#ffe19f','?']],60)+star(409,74,14,paper)],
  'puzzle-master':['#4d3956','#fae6a3','#f1a9bd',box(171,43,205,205,'#392b50',12)+range(9,i=>{const x=180+i%3*63,y=52+Math.floor(i/3)*63;return i===4?'':g(box(0,0,59,59,['#f5c2b6','#f8d694','#e9aad0'][Math.floor(i/3)],4)+path(i<3?'M0 56 24 23 48 49 59 28V59H0Z':'M0 17 20 9 44 31 59 17V59H0Z',i<3?'#a785bf':'#8875ac'),`translate(${x} ${y})`);})+arrow(296,144,'#ffecb3',180)+star(390,91,16,paper)],
  snake:['#184737','#8be7a4','#f8b78b',box(122,46,296,207,'#285d4f',13)+range(6,i=>zigzag(`M132 ${58+i*36}h273`,'#377b62',1))+range(8,i=>zigzag(`M${133+i*38} 58v181`,'#377b62',1))+zigzag('M165 204H230V155H185V94H328V128','#a8f3a1',27)+dot(328,140,21,'#bdf8a1')+dot(320,145,3,dark)+dot(336,145,3,dark)+dot(383,157,12,'#f19783')+zigzag('M383 146l6-9','#e6eea0',4)],
  'falling-blocks':['#302854','#b2a1ff','#92e7df',box(164,29,220,238,'#231d43',15)+range(6,i=>zigzag(`M175 ${48+i*40}h197`,'#675d8d',1))+blocks(184,52,'#ba9bfa',[[0,0],[1,0],[1,1],[2,1]])+blocks(274,136,'#a6e3e3',[[0,0],[0,1],[0,2],[1,2]])+blocks(184,212,'#f6b9db',[[0,0],[1,0]])+star(347,87,15,paper)],
  'reaction-test':['#652c49','#ffb48e','#fae585',ring(269,147,101,'#a7536e',3)+ring(269,147,84,'#bd637c',5)+dot(269,154,66,'#401f3f')+dot(269,141,66,'#ff9f8c')+ring(269,140,52,'#ffdec6',3)+path('M275 98 236 145H269L259 186 304 133H272Z','#ffedb9')+star(384,94,23,'#ffe9b9')+star(168,195,15,'#ffe9b9')],
  'aim-challenge':['#54334f','#f4b1ce','#b3dcfe',dot(272,146,103,'#b06a9e')+ring(272,146,83,'#ffd9e8',15)+ring(272,146,52,'#eaa4c8',10)+dot(272,146,24,'#ffe2c9')+zigzag('M272 31v61m0 108v61M155 146h61m110 0h61','#f7dafc',5)+ring(291,131,13,'#282342',4)],
  'endless-jump':['#29345e','#a6c4ff','#ffc898',path('M118 237h118v28H118ZM261 181h90v24h-90ZM370 112h84v25h-84Z','#8a89d9')+path('M118 237h118v7H118ZM261 181h90v7h-90ZM370 112h84v7h-84Z','#c4c7fc')+path('M169 219Q194 92 294 152T402 61','none','#ffce9a',4)+g(dot(0,0,23,'#ffce94')+dot(6,-3,3,dark)+zigzag('M-8 22l-12 10m28-12 14 2','#ffce94',7),'translate(251 101) rotate(-18)')+star(395,60,18,paper)],
  'orbit-logic':['#302959','#a9e6f4','#f4b9e7',`<ellipse cx="268" cy="145" rx="125" ry="48" transform="rotate(-25 268 145)" fill="none" stroke="#abdff2" stroke-width="4"/><ellipse cx="268" cy="145" rx="114" ry="62" transform="rotate(32 268 145)" fill="none" stroke="#d7a7f1" stroke-width="3"/>`+dot(268,145,47,'#ab9bf4')+path('M226 130q62 11 67-22m-67 57q37 28 86 0','none','#d5cbff',5)+dot(369,93,15,'#ffd1b2')+dot(185,203,11,'#a7f4df')+star(388,193,16,'#f5d4f0')],
  'element-lab':['#204c48','#c3e99d','#83d5ec',path('M208 52h77m-66 0v67l-58 94q-15 29 18 34h146q33-5 18-34l-66-94V52','#9de1d6',paper,4)+path('M188 176q31-23 65-10 30 12 67 11l22 38q12 25-18 28H180q-25-2-15-24Z','#d4e68d')+dot(218,210,8,'#75ae79')+dot(264,188,12,'#83ba85')+dot(290,221,5,'#75ae79')+dot(304,85,11,'#b4efce')+dot(331,56,6,'#b4efce')+star(172,100,14,paper)],
  'deep-earth':['#583148','#ffad8b','#f0dc9f',dot(263,142,101,'#78b7a3')+path('M177 92 218 53 259 48 267 75 235 91 239 122 210 138 175 123Z','#b4d7a4')+path('M263 142 347 86A100 100 0 0 1 263 242Z','#ffae85')+path('M263 142 325 100A74 74 0 0 1 263 216Z','#e97d78')+path('M263 142 302 116A47 47 0 0 1 263 189Z','#ffdc99')+path('M263 142 278 132A18 18 0 0 1 263 160Z',paper)+zigzag('M338 121h61m-50 37h70m-99 36h76','#ffd2a2',3)],
  'world-cup-vault':['#4b432e','#fae4a4','#aadc9f',ring(268,139,112,'#8e7753',3)+ring(268,139,91,'#8e7753',3)+path('M228 189h81l14 36H213Z','#ffc984')+path('M220 72h95q-1 67-35 77v41h-26v-41q-31-10-34-77Z','#ffe09e')+zigzag('M221 84h-32q0 47 47 50m79-50h32q0 47-47 50','#fbcf90',9)+ball(267,102,23)+star(171,81,12,paper)+star(363,185,16,'#f9dc9d')],
  'touchline-rivals':['#244e57','#c2efa0','#91daf4',pitch('#397976')+zigzag('M142 183 228 121 281 156 370 81','#e8ecb6',5)+arrow(376,80,'#f9d298',-37)+[ [140,182],[229,122],[280,156],[175,100],[331,199] ].map(([x,y],i)=>dot(x,y,10,i>2?'#f9bca1':'#c9ee9a')).join('')],
  'player-radar':['#382b5d','#8ce3f6','#b6b2fa',dot(267,145,108,'#242b54')+range(4,i=>ring(267,145,24+i*24,'#507da0',2))+zigzag('M158 145h218M267 37v216M190 68l154 154m0-154L190 222','#507da0',2)+path('M267 145V38A107 107 0 0 1 368 110Z','#92dff48c')+dot(332,96,10,'#b1f1f8')+dot(227,177,7,'#edabe0')+dot(291,196,6,'#edabe0')+person(267,153,'#d7d1fc',.61)],
} satisfies Record<Game['id'],Scene>;
