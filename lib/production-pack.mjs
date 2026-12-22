// Staging data is resolved once, before opening a script. There are no
// recipe identifiers or production-specific paths in the renderer.
const backdrops={
  'cooking-show':'kitchen','educational-explainer':'laboratory','kids-educational':'classroom',
  'serialized-drama':'courtroom','mini-documentary':'beach','sci-fi-anthology':'orbital',
  'mystery':'library','sketch-comedy':'park','podcast-discussion':'music',
  'behind-the-scenes':'aquarium','experimental-variety':'retro','vertical-short':'canyon'
};
const directions={
  'game-show':[[0,'present','cheer'],[5,'cheer','surprised'],[10,'skeptical','deadpan']],
  'late-night-talk':[[0,'wave','laugh'],[3,'point','skeptical'],[7,'laugh','nod']],
  'sitcom':[[0,'concerned','deadpan'],[3,'think','skeptical'],[6,'surprised','laugh']],
  'news-bulletin':[[0,'present','nod'],[3,'point','concerned']],
  'documentary':[[1,'think','nod'],[5,'point','surprised']]
};
export function stageRecipe(source){
  const recipe=structuredClone(source);
  const {lines,id}=recipe;
  if(backdrops[id]) recipe.set=backdrops[id];
  for(const [i,action,reaction] of directions[id]||[]){
    if(lines[i]) lines[i].acting={action,reaction,intensity:.8};
  }
  const at=i=>lines.slice(0,i).reduce((t,l)=>t+l.duration,0);
  if(id==='game-show') recipe.cues=[0,5,12].map((line,i)=>({type:'scoreboard',title:'TOBY $',detail:'POT $',start:at(line),duration:at([5,12,lines.length][i])-at(line),scoreA:[0,100,0][i],scoreB:[100,500,0][i]}));
  if(id==='news-bulletin') recipe.cues=[{type:'ticker',start:at(2),duration:at(5)-at(2),title:'PIER 9',detail:'Developing story • The Dizzy Clam • Lantern Bay'}];
  if(id==='station-promo') recipe.cues=[{type:'bumper',start:0,duration:2,title:'RizzTV',detail:'Ten channels. One pier.'}];
  if(id==='serialized-drama') lines.at(-1).camera={framing:'speaker',motion:'push',easing:'smooth'};
  return recipe;
}
