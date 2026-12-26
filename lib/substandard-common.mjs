// Standing sets, props and blocking reused from episode three onwards.
import * as A from './substandard-art.mjs';
import * as B from './substandard-art2.mjs';
import * as X from './substandard-art3.mjs';
import {prop,put} from './substandard-kit.mjs';

export const day={location:'studio',lighting:'day'},dusk={location:'studio',lighting:'dusk'};
export const water=(y=474)=>prop('water',A.water(),640,y,900),back=(y=440)=>prop('waterback',A.backWater(),640,y,20);
export const whistle=prop('whistle',B.whistle(),0,-236,790,{ownerId:'m'}),ring=prop('ring',B.swimRing(),0,-190,795,{ownerId:'k',scale:.98});
export const can=prop('can',A.can(),70,-196,802,{ownerId:'t',scale:.78}),bag=prop('briefcase',A.briefcase(),-84,-96,801,{ownerId:'t',scale:.72});
export const lap=prop('briefcase',A.briefcase(),-6,-128,801,{ownerId:'t',scale:.72});
export const dry=[prop('umbrella',A.umbrella(),-34,-176,800,{ownerId:'t',scale:.92}),prop('drips',A.dripRing(),-24,-366,801,{ownerId:'t'}),can];
export const apron=prop('apron',B.apron(),0,-196,600,{ownerId:'cap',scale:1.02});
export const towel=who=>prop('towel-'+who,B.towel(),0,-292,600,{ownerId:who,scale:.92});
export const officeActors=[put('m',500,800,1.38,{z:610}),put('k',662,806,1.36,{z:620}),put('t',890,775,1.34,{z:700})];
export const officeProps=[prop('bucketseat',A.bucket(),890,704,600,{scale:1.35}),lap,can,whistle,ring,prop('sign',B.sign(),906,262,2,{rotation:-3})];
export const table=[prop('spread',B.spread(),650,628,700),prop('roast',B.ham(),650,532,710,{scale:.92})];
export const sonarActors=[put('m',350,690,1.04,{z:690}),put('k',860,692,1.04,{z:691}),put('t',1090,676,1.02,{z:640})];

// Ordinary-sized geese paddling about. Each drifts across its own patch of water.
export function flock(count,from,to,{y=462,skip=[]}={}){
  return Array.from({length:count},(_,i)=>{
    const x=40+((i*367)%1200),drift=(i%2?-1:1)*(70+(i*29)%80),front=i%3===0;
    return prop('gerald'+(i+1),X.smallGoose(i===1),x,y+(front?26:-6)+(i%4)*3,front?896:640+i,{scale:front?.27:.21,flip:drift<0,path:[{at:to,x:Math.max(30,Math.min(1250,x+drift)),y:y+(front?26:-6)+(i%4)*3}]});
  }).filter((_,i)=>!skip.includes(i));
}
// The whole flock in formation, with the submarine out in front.
export function formation(from,to,{x=905,y=330,scale=.27,step=[112,50],travel=90}={}){
  const geese=Array.from({length:14},(_,i)=>{const rank=Math.floor(i/2)+1,side=i%2?1:-1;
    const gx=x-40-rank*step[0],gy=y+side*rank*step[1]+18;return prop('goose'+(i+1),B.gooseSwim({label:i===3}),Math.max(26,gx),gy,20+i,{scale:scale*(1-rank*.02),path:[{at:to,x:Math.max(26,gx+travel),y:gy}]})}).filter(g=>g.y>148);
  return [...geese,prop('boat',B.sub(),x+90,y+20,60,{scale:.52,path:[{at:to,x:x+90+travel,y:y+20}]})];
}
export const blips=(set,cx,cy,r,from,to,a,b,s,n='contact')=>set.map(([x,y],i)=>prop(n+(i+1),A.contact(),cx+x*r*a,cy+y*r*a,30+i,{scale:s,start:from+.25+i*.06,path:[{at:to,x:cx+x*r*b,y:cy+y*r*b}]}));
export const wedge=Array.from({length:14},(_,i)=>{const rank=Math.floor(i/2)+1;return [-.12*rank,(i%2?1:-1)*.085*rank]});
export const gaze=(who,target,extra={})=>Object.fromEntries(who.map(a=>[a,{gaze:target,...extra}]));
