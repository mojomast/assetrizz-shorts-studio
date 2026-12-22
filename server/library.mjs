import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {starterItems} from '../lib/starter.mjs';
import {normalizeMotion} from '../lib/motions.mjs';
import {normalizeStage} from '../lib/stage.mjs';
import {normalizeCues} from '../lib/graphics.mjs';
import {episode} from '../lib/network.mjs';
import {locations,propKinds} from '../lib/scenery-vocabulary.mjs';

function check(ok,message,status=400){if(!ok)throw Object.assign(new Error(message),{status});}
function record(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function text(v,max=160){check(typeof v==='string'&&v.trim()&&v.length<=max,`Expected 1–${max} characters`);return v.trim();}
function id(v){
  check(typeof v==='string'&&/^[\w-][\w.-]{0,127}$/.test(v)&&!v.includes('..')&&!Object.hasOwn(Object.prototype,v),'Invalid identifier');
  return v;
}
function pin(v){
  check(typeof v?.version==='string'&&/^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/.test(v.version),'Expected version major.minor.patch');
  return {id:id(v.id),version:v.version};
}
function key(v){return `${v.id}@${v.version}`;}
function list(v,max=100){check(Array.isArray(v)&&v.length<=max,`Expected up to ${max} entries`);return v;}
function canonical(v,depth=0){
  check(depth<=48,'JSON nesting too deep');
  if(Array.isArray(v))return v.map(x=>canonical(x,depth+1));
  if(record(v))return Object.fromEntries(Object.keys(v).sort().map(k=>{
    check(!['__proto__','prototype','constructor'].includes(k),'Unsafe JSON key');
    return [k,canonical(v[k],depth+1)];
  }));
  check(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v),'Invalid JSON value');
  return v;
}
// Templates can refer to actors supplied later by the destination episode.
function stagePart(type,v){
  const scene=type==='scene'?v:{id:'sample',name:'Sample',location:'studio',placements:[],props:type==='prop'?[v]:[]};
  check(locations.includes(scene.location),'Unknown location');
  check(scene.lighting===undefined||['day','dusk','night'].includes(scene.lighting),'Unknown lighting');
  const ids=new Set(list(scene.placements,4096).map(p=>id(p.actorId)));
  for(const p of list(scene.props,4096)){
    check(propKinds.includes(p.kind),'Unknown prop');
    if(p.ownerId!=null)ids.add(id(p.ownerId));
  }
  const actors=type==='character'?[v]:Array.from(ids,id=>({id,name:'Target'}));
  const result=normalizeStage({version:1,actors,scenes:[scene]});
  if(type==='character')return result.actors[0];
  return type==='prop'?result.scenes[0].props[0]:result.scenes[0];
}
function payload(type,v){
  if(type==='other')return v;
  check(record(v),'Expected item data object');
  switch(type){
    case 'motion':return normalizeMotion(v);
    case 'graphics':return {cues:normalizeCues(list(v.cues))};
    case 'episode':return episode(v);
    case 'character':case 'prop':case 'scene':return stagePart(type,v);
    case 'camera':
      check(Object.keys(v).length&&Object.keys(v).every(k=>['focus','shot','zoom'].includes(k)),'Expected camera settings');
      if(v.focus!==undefined)list(v.focus).forEach(id);
      if(v.zoom!==undefined)check(Number.isFinite(v.zoom)&&v.zoom>=.5&&v.zoom<=5,'Invalid zoom');
      if(v.shot!==undefined)check(['auto','wide','left','right'].includes(v.shot),'Invalid shot');
      break;
    default:check(false,'Unknown resource type');
  }
  return v;
}
function normalize(raw){
  const v=canonical(raw),ref=pin(v),type=id(v.type);
  let data;
  check(Object.hasOwn(v,'data'),'Missing data');
  try{data=payload(type,v.data);}catch(e){check(false,`${key(ref)}: ${e.message}`);}
  const item={...ref,type,name:text(v.name),data,tags:[...new Set(list(v.tags??[],50).map(t=>text(t,64)))],
    dependencies:list(v.dependencies??[]).map(pin)};
  if(type==='episode')for(const r of data.resources??[]){
    if(!item.dependencies.some(d=>key(d)===key(r)))item.dependencies.push(pin(r));
  }
  check(new Set(item.dependencies.map(key)).size===item.dependencies.length,'Duplicate dependency');
  if(v.description!==undefined){check(typeof v.description==='string'&&v.description.length<=4000,'Invalid description');item.description=v.description.trim();}
  for(const field of ['license','provenance','review'])if(v[field]!==undefined){
    check(record(v[field])||typeof v[field]==='string',`Invalid ${field}`);item[field]=v[field];
  }
  item.hash=createHash('sha256').update(JSON.stringify(canonical({type,data}))).digest('hex');
  check(Buffer.byteLength(JSON.stringify(item))<=1024*1024,'Item exceeds 1 MiB',413);
  return item;
}

// Keep versioned content separate from mutable discovery and usage fields.
const schema=`
  CREATE TABLE IF NOT EXISTS library_meta(revision INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS resources(
    id TEXT, version TEXT, type TEXT NOT NULL, status TEXT NOT NULL,
    content TEXT NOT NULL, search TEXT NOT NULL, favorite INTEGER NOT NULL DEFAULT 0,
    uses INTEGER NOT NULL DEFAULT 0, lastUsed INTEGER, updated INTEGER NOT NULL,
    PRIMARY KEY(id,version)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS resource_filter ON resources(status,type);
  CREATE TRIGGER IF NOT EXISTS frozen BEFORE UPDATE ON resources
    WHEN OLD.status IN ('published','deprecated') AND
      (NEW.content<>OLD.content OR NEW.id<>OLD.id OR NEW.version<>OLD.version OR NEW.type<>OLD.type
       OR (NEW.status<>OLD.status AND NOT (OLD.status='published' AND NEW.status='deprecated')))
    BEGIN SELECT RAISE(ABORT,'Immutable publication'); END;
  CREATE TRIGGER IF NOT EXISTS permanent BEFORE DELETE ON resources
    WHEN OLD.status IN ('published','deprecated') BEGIN SELECT RAISE(ABORT,'Immutable publication'); END;
  CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, content TEXT NOT NULL, dedup TEXT UNIQUE) STRICT;
  CREATE TABLE IF NOT EXISTS library_packs(name TEXT PRIMARY KEY, digest TEXT NOT NULL) STRICT;
`;
const starterPack = createHash('sha256').update(JSON.stringify(starterItems)).digest('hex');
function find(db,ref){return db.prepare('SELECT * FROM resources WHERE id=? AND version=?').get(ref.id,ref.version);}
function mutable(row){return ['draft','review'].includes(row.status);}
function fold(s){return s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');}
function write(db,item,status,revision){
  check(['draft','review','published','deprecated'].includes(status),'Unknown status');
  const existing=find(db,item);
  check(!existing||mutable(existing),'Immutable publication; choose a new version',409);
  const family=db.prepare('SELECT type FROM resources WHERE id=? LIMIT 1').get(item.id);
  check(!family||item.type===family.type,'Resource type cannot change');
  for(const ref of item.dependencies)check(find(db,ref)?.status==='published',`Expected published dependency ${key(ref)}`,409);
  const search=fold([key(item),item.type,item.name,item.description,...item.tags,...item.dependencies.map(key),
    JSON.stringify(item.provenance),JSON.stringify(item.license),item.hash].join(' '));
  db.prepare(`INSERT INTO resources(id,version,type,status,content,search,updated) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(id,version) DO UPDATE SET status=excluded.status,content=excluded.content,search=excluded.search,updated=excluded.updated`)
    .run(item.id,item.version,item.type,status,JSON.stringify(item),search,revision);
}
function batch(db,items,revision){
  check(list(items,500).length,'Empty import');
  const pending=new Map();
  for(const raw of items){
    const item=normalize(raw),status=raw.status??'draft',k=key(item);
    check(!pending.has(k),`Duplicate ${k}`,409);
    pending.set(k,{item,status});
  }
  // Only published versions can be dependencies. Insert prerequisites first, even for unordered packs.
  while(pending.size){
    const before=pending.size;
    for(const [k,{item,status}] of pending){
      if(item.dependencies.some(d=>pending.has(key(d))))continue;
      const old=find(db,item);
      if(!old)write(db,item,status,revision);
      else check(old.content===JSON.stringify(item)&&old.status===status,`Conflicting import ${k}`,409);
      pending.delete(k);
    }
    check(pending.size<before,'Circular dependencies',409);
  }
}

function queue(db,body,revision){
  const patch=canonical(body.request),update=body.action==='update';
  check(record(patch),'Expected request');
  const k=id(patch.id??body.id??(update?undefined:randomUUID()));
  const row=db.prepare('SELECT content FROM requests WHERE id=?').get(k);
  if(update)check(row,'Unknown request',404);
  const previous=row&&JSON.parse(row.content);
  const req={status:'open',priority:'normal',...previous,...patch,id:k,created:previous?.created??revision,updated:revision};
  req.type=id(req.type);req.description=text(req.description,4000);
  id(req.status);
  if(typeof req.priority==='string')text(req.priority,32);
  else check(Number.isFinite(req.priority),'Invalid priority');
  if(req.resource!==undefined){
    req.resource=pin(req.resource);
    check(['published','deprecated'].includes(find(db,req.resource)?.status),'Unknown publication');
  }
  const closed=['done','fulfilled','closed','rejected','cancelled','completed','resolved'].includes(req.status);
  const dedup=closed?null:fold(`${req.type} ${req.description}`);
  const duplicate=dedup&&db.prepare('SELECT id FROM requests WHERE dedup=?').get(dedup);
  if(!update&&duplicate&&(!row||duplicate.id===k))return;
  check(update||!row,'Request ID already in use',409);
  check(!duplicate||duplicate.id===k,'Duplicate open request',409);
  const content=JSON.stringify(req);
  check(Buffer.byteLength(content)<=16384,'Request exceeds 16 KiB',413);
  db.prepare(`INSERT INTO requests VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content,dedup=excluded.dedup`)
    .run(k,content,dedup);
}
function mutate(db,body,revision){
  const {action,item}=body;
  if(action==='request'||action==='update')return queue(db,body,revision);
  if(action==='import')return batch(db,body.items,revision);
  if(action==='save'||action==='publish'&&item!==undefined){
    const resource=normalize(item);
    return write(db,resource,action==='publish'?'published':item.status==='review'?'review':'draft',revision);
  }
  check(['publish','deprecate','delete','favorite','use'].includes(action),'Unknown library action');
  const ref=pin(body),row=find(db,ref);
  check(row,'Unknown version',404);
  if(action==='publish')return write(db,JSON.parse(row.content),'published',revision);
  const params=[ref.id,ref.version];
  if(action==='delete'){
    check(mutable(row),'Only drafts can be deleted',409);
    db.prepare('DELETE FROM resources WHERE id=? AND version=?').run(...params);
  }else if(action==='favorite'){
    const value=body.favorite??!row.favorite;
    check(typeof value==='boolean','Expected favorite flag');
    db.prepare('UPDATE resources SET favorite=? WHERE id=? AND version=?').run(Number(value),...params);
  }else{
    check(row.status==='published','Expected publication',409);
    if(action==='use')db.prepare('UPDATE resources SET uses=uses+1,lastUsed=? WHERE id=? AND version=?').run(Date.now(),...params);
    else db.prepare("UPDATE resources SET status='deprecated',updated=? WHERE id=? AND version=?").run(revision,...params);
  }
}
function snapshot(db,revision,q){
  const conditions=[],params=[];
  for(const field of ['status','type','id','version']){
    const value=q.get(field)||(field==='status'?'published':null);
    if(value&&!(value==='all'&&['status','type'].includes(field))){conditions.push(`${field}=?`);params.push(value);}
  }
  const query=fold(q.get('q')||'');
  check(query.length<=512,'Search too long');
  if(query)for(const term of list(query.split(' '),32)){conditions.push('instr(search,?)>0');params.push(term);}
  const where=conditions.length?' WHERE '+conditions.join(' AND '):'';
  const limit=Number(q.get('limit')??500),offset=Number(q.get('offset')??0);
  check(Number.isSafeInteger(limit)&&limit>0&&Number.isSafeInteger(offset)&&offset>=0,'Invalid pagination');
  const {total}=db.prepare('SELECT COUNT(*) AS total FROM resources'+where).get(...params);
  const rows=db.prepare(`SELECT content,status,favorite,uses,lastUsed FROM resources${where}
    ORDER BY updated DESC,id,version LIMIT ? OFFSET ?`).all(...params,Math.min(limit,500),offset);
  const items=rows.map(({content,status,favorite,uses,lastUsed})=>({...JSON.parse(content),status,favorite:!!favorite,uses,lastUsed}));
  const requests=db.prepare('SELECT content FROM requests ORDER BY dedup IS NULL,rowid DESC').all().map(r=>JSON.parse(r.content));
  return {revision,items,requests,total};
}

export function createLibrary(dir){
  mkdirSync(dir,{recursive:true});
  const db=new DatabaseSync(join(dir,'library.sqlite'));
  function transaction(write,preview,fn){
    db.exec(write?'BEGIN IMMEDIATE':'BEGIN');
    try{
      const result=fn();
      db.exec(preview?'ROLLBACK':'COMMIT');
      return result;
    }catch(error){db.exec('ROLLBACK');throw error;}
  }
  try{
    db.exec('PRAGMA busy_timeout=2000; PRAGMA synchronous=FULL');
    transaction(true,false,()=>{
      db.exec(schema);
      const meta=db.prepare('SELECT revision FROM library_meta').get();
      if(!meta){
        db.exec('INSERT INTO library_meta VALUES(0)');
        if(starterItems.length)batch(db,starterItems,0);
        db.prepare('INSERT OR REPLACE INTO library_packs VALUES(?,?)').run('starter',starterPack);
      }else{
        // Additive starter-pack upgrades: preserve every existing row, draft, pin and user publication.
        const seeded=db.prepare('SELECT digest FROM library_packs WHERE name=?').get('starter');
        if(seeded?.digest!==starterPack){
          const exists=db.prepare('SELECT 1 FROM resources WHERE id=? AND version=?');
          const inserted=starterItems.filter(raw=>{const item=normalize(raw);return !exists.get(item.id,item.version)}).length;
          if(inserted){
            const next=meta.revision+1;
            batch(db,starterItems,next);
            db.prepare('UPDATE library_meta SET revision=?').run(next);
          }
          db.prepare('INSERT OR REPLACE INTO library_packs VALUES(?,?)').run('starter',starterPack);
        }
      }
    });
  }catch(e){db.close();throw e;}
  function library(query,body=null,scopes=[]){
    const write=body!==null;
    if(write){
      check(Array.isArray(scopes)&&scopes.includes('edit'),'Requires edit permission',403);
      check(record(body)&&(body.preview===undefined||typeof body.preview==='boolean'),'Expected action and optional boolean preview');
    }
    return transaction(write,body?.preview,()=>{
      let {revision}=db.prepare('SELECT revision FROM library_meta').get();
      if(!write)return snapshot(db,revision,query);
      check(body.revision===revision,'Refresh before editing the library',409);
      mutate(db,body,revision+1);
      if(!body.preview)db.prepare('UPDATE library_meta SET revision=?').run(++revision);
      const result=snapshot(db,revision,new URLSearchParams('status=all'));
      if(body.preview)result.preview=true;
      return result;
    });
  }
  library.close=()=>db.close();
  return library;
}
