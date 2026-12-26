// Reusable props harvested from every production. The painters live in props-list.mjs (vector art is
// re-exported; code private to a film or ad is copied into props-<name>.mjs). Each is shifted by its measured
// bounds so the origin is the bottom centre.
import list from './props-list.mjs';
import boxes from './props-boxes.mjs';

export default list.map(([slug,name,description,tags,source,paint])=>{
  const [x,y,w,h]=boxes[slug];
  return {id:'prop.'+slug,kind:'prop',name,description,tags:[...new Set([...slug.split('-'),...tags.split(' ')])],source,size:[w,h],
    draw:(k,opts={})=>k.layer({x:-(x+w/2),y:-(y+h)},()=>paint(k,opts))};
});
