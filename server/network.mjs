import fs from 'node:fs';
import path from 'node:path';
import {seed,transact,commands,branching,sparseStageExample} from '../lib/network.mjs';
import {episodeDurationMs} from '../lib/branching.mjs';
import {pilots} from '../lib/pilots.mjs';
import {stageRecipe} from '../lib/production-pack.mjs';
import {episode as validateEpisode} from '../lib/network.mjs';
import {xmltv,scheduledIds} from '../lib/schedule.mjs';
import {normalizePresets} from '../lib/presets.mjs';
import {createAutopilot} from './autopilot.mjs';
import {createHls} from './hls.mjs';
import {rigPath} from './rig-assets.mjs';
import {generateMotion,gestures,stockClips} from '../lib/motions.mjs';
import {createAudience} from './audience.mjs';
import {createUniverse} from './universe.mjs';
import {createVoice} from './voice.mjs';
import {createRenderer,subtitles,plan} from './render.mjs';
import {randomUUID} from 'node:crypto';
import {broadcastable} from '../lib/editorial.mjs';
import {createFactory} from './factory.mjs';
import {enforceLocks,revise,revisionIndex} from './revisions.mjs';
import {expandSeason} from '../lib/season.mjs';
import {toStage} from '../lib/stage.mjs';
import {choreograph,recipes as interactions} from '../lib/choreography.mjs';
import {planCoverage,strategies} from '../lib/coverage.mjs';
import {applyItem} from '../lib/apply-item.mjs';
import {harvest} from '../lib/harvest.mjs';
import {createLibrary} from './library.mjs';
import {createForge} from './asset-forge.mjs';
import {createOps} from './inventory.mjs';
import {createShowrunner} from './showrunner-engine.mjs';
import {createDirector} from './director.mjs';
import {createSound} from './sound.mjs';
import {createCreativeDirector} from './conversation-engine.mjs';
import {isProgressPoll,slimPoll} from './poll-trim.mjs';
import {activeCuts,cutIndex,findCut,playout,publishCut,verifyCuts} from './cuts.mjs';
import {pinSlot,scheduledCuts} from './slot-pins.mjs';

const permissions=['edit','schedule','render','editorial','moderate','continuity'];
let recipes=pilots;
try {
  const pack=await import('../lib/shows.mjs');
  const staged=pack.recipes.map(stageRecipe);
  staged.forEach(validateEpisode);
  recipes=[...pilots,...staged];
} catch (error) { console.warn('Optional show pack unavailable:',error.message); }
// A single Node process owns the network. Never yield between CAS and rename.
export function createNetwork(dir,{send,readBody,assets,serveFile,settings}={}) {
  const file=path.join(dir,'network.json');
  let state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
  function persist(next) {
    fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600,flush:true});
    fs.renameSync(file+'.tmp',file);
    state=next;
  }
  if(!state) persist({network:seed(recipes),history:[],winners:[]});
  if(state.network.version!==1) throw new Error('Unsupported network version');
  const get=()=>state.network;
  verifyCuts(state);
  const live=()=>playout(state);
  const resolveEpisode=(episodeId,cutId)=>cutId==null?get().episodes.find(e=>e.id===episodeId):findCut(state,episodeId,cutId).episode;
  // Open lazily but synchronously on first need. Every writer (HTTP, factory, autopilot)
  // validates immutable resource pins against the same SQLite catalogue, including a
  // cold process whose first operation is an autopilot or factory commit.
  let library;
  function openLibrary(){return library??=createLibrary(dir)}
  const forge=createForge(openLibrary,{
    maxAttempts:Math.max(1,Math.min(10,Number(process.env.TV_FORGE_MAX_ATTEMPTS||3)||3))
  });
  function change(request,scopes,actor,winner) {
    if(!scopes.includes('editorial') && Array.isArray(request.operations)) {
      for(const op of request.operations) if(op.type==='episode.save') {
        const previous=get().episodes.find(e=>e.id===op.episode?.id);
        if(JSON.stringify(previous?.editorial)!==JSON.stringify(op.episode?.editorial)) throw Object.assign(new Error('Requires editorial permission'),{status:403});
      }
    }
    let publication;
    const network=transact(get(),request,scopes,Date.now(),next=>{
      if(request.publishEpisodeId===undefined) return playout(state,next);
      if(actor!=='operator') throw Object.assign(new Error('Requires operator'),{status:403});
      // Use the normalized, post-operation episode and its timing for station.take.
      publication=publishCut({...state,network:next},{action:'publish',episodeId:request.publishEpisodeId,revision:request.revision},actor);
      pinSlot(next,request,activeCuts(publication).get(request.publishEpisodeId));
      return playout(publication,next);
    });
    for(const op of request.operations)if(op.type==='episode.save'&&op.episode.resources?.length){
      const previous=get().episodes.find(e=>e.id===op.episode.id)?.resources??[];
      for(const pin of op.episode.resources){
        if(previous.some(p=>p.id===pin.id&&p.version===pin.version))continue;
        const matches=openLibrary()(new URLSearchParams({id:pin.id,version:pin.version}));
        if(!matches.total)throw Error(`Missing published resource ${pin.id}@${pin.version}`);
      }
    }
    enforceLocks(state,network);
    if(request.preview===true) return network;
    const record={revision:network.revision,actor,at:Date.now(),operations:request.operations.map(o=>({type:o.type,id:o.station?.id??o.episode?.id??o.episodeId??o.stationId}))};
    if(publication) record.operations.push(...publication.history[0].operations);
    persist({...(publication??state),network,history:[record,...state.history].slice(0,200),winners:winner?[...state.winners,winner]:state.winners});
    return network;
  }
  const universe=createUniverse(dir,live);
  function publish(winner) {
    universe.publish(winner.episodeId,winner.pollId);
    winner.published=true;
    persist(state);
  }
  for(const winner of state.winners) if(!winner.published) publish(winner);
  // Branch winners never touch the parent station clock. A wall-clock window on the
  // network snapshot overlays the branch episode; canon comes only from that episode.
  // The branch window and the canon receipt are both idempotent by poll ID.
  function commitDecision(outcome) {
    const {stationId,pollId,episodeId,decisionId,parentEpisodeId,optionId,label,start,end}=outcome;
    const offsetMs=Number.isSafeInteger(outcome.offsetMs)&&outcome.offsetMs>=0?outcome.offsetMs:0;
    const existingWinner=state.winners.find(w=>w.pollId===pollId);
    const existingBranch=(state.network.branches||[]).find(b=>b.pollId===pollId);
    if(existingWinner&&existingBranch){
      if(!existingWinner.published) publish(existingWinner);
      return {episodeId:existingBranch.episodeId,...(existingBranch.offsetMs?{offsetMs:existingBranch.offsetMs}:{}),start:existingBranch.start,end:existingBranch.end};
    }
    let network=state.network;
    let branch=existingBranch;
    if(!branch){
      const draft=structuredClone(state.network);
      const episode=live().episodes.find(e=>e.id===episodeId);
      const full=episodeDurationMs(episode);
      if(!episode||!full||!broadcastable(episode))throw Error('Winning branch episode is unavailable');
      if(offsetMs>=full)throw Error('Winning branch offset is outside the episode');
      branch={stationId,pollId,decisionId,parentEpisodeId,optionId,label,episodeId,...(offsetMs?{offsetMs}:{}),start,end};
      const kept=(draft.branches||[]).filter(b=>b.pollId!==pollId);
      const station=kept.filter(b=>b.stationId===stationId).sort((a,b)=>a.start-b.start);
      const dropped=new Set(station.slice(0,Math.max(0,station.length-19)).map(b=>b.pollId));
      draft.branches=[...kept.filter(b=>!dropped.has(b.pollId)),branch];
      draft.revision++;
      network=draft;
    }
    const winner=existingWinner??{stationId,episodeId,pollId,kind:'decision',decisionId,parentEpisodeId,optionId,label};
    const record={revision:network.revision,actor:'audience',at:Date.now(),operations:[{type:'branch.aired',id:stationId}]};
    persist({...state,network,
      history:network===state.network?state.history:[record,...state.history].slice(0,200),
      winners:existingWinner?state.winners:[...state.winners,winner]});
    const pending=state.winners.find(w=>w.pollId===pollId);
    if(pending&&!pending.published) publish(pending);
    return {episodeId:branch.episodeId,...(branch.offsetMs?{offsetMs:branch.offsetMs}:{}),start:branch.start,end:branch.end};
  }
  const audience=createAudience(dir,live,(stationId,episodeId,pollId)=>{
    const previous=state.winners.find(w=>w.pollId===pollId);
    if(previous) {if(!previous.published) publish(previous);return;}
    const winner={stationId,episodeId,pollId};
    change({revision:get().revision,operations:[{type:'station.take',stationId,episodeId}]},['schedule'],'audience',winner);
    publish(winner);
  },{commitDecision});
  const viewerBranches=network=>{
    const ids=new Set(network.stations.filter(s=>s.enabled).map(s=>s.id));
    return (network.branches||[]).filter(b=>ids.has(b.stationId));
  };
  const voice=createVoice(dir);
  const renderer=createRenderer(dir);
  const hls=createHls(dir,live,renderer);
  const factory=createFactory(dir,live,renderer,(stationId,episodeId)=>{
    const station=get().stations.find(s=>s.id===stationId);
    if(!station?.enabled) throw new Error('Station unavailable');
    if(station.playlist.includes(episodeId)) return;
    change({revision:get().revision,operations:[{type:'station.save',station:{...station,playlist:[...station.playlist,episodeId]}}]},['schedule'],'factory');
  },episodeId=>activeCuts(state).get(episodeId)?.id);
  const autopilot=createAutopilot(dir,get,request=>change(request,['edit'],'autopilot'),factory.queue,factory.status,factory.cancel);
  const ops=createOps(dir,live,renderer,factory);
  // The showrunner pipeline owns editorial review gating (auto for fiction/satire, human approval
  // for factual/human review) and sets the episode's editorial policy when it saves a scheduled episode.
  const showrunner=createShowrunner(dir,get,(request,scopes,actor)=>change(request,actor==='showrunner'?[...new Set([...scopes,'editorial'])]:scopes,actor));
  const sound=createSound({get,change});
  async function callAutopilot(path,body,method='POST'){
    let status=200,data=null;
    const res={writeHead(code){status=code;},end(text){try{data=JSON.parse(text);}catch{data=text;}}};
    await autopilot({method,headers:{'Content-Type':'application/json'}},res,new URL('/api/autopilot/'+path,'http://director.local'),body);
    return {status,data};
  }
  const director=createDirector(dir,get,change,{
    getLocks:()=>state.locks||[],
    library:(query,body,scopes)=>openLibrary()(query,body,scopes),
    renderFrame:(episode,station,t,options)=>renderer.frame(episode,station,t,options),
    runShowrunner:({brief,policy})=>showrunner.run({brief,policy}),
    queueFactory:(stationId,episodeId)=>factory.queue(stationId,episodeId),
    autopilotStart:(request)=>callAutopilot('start',request),
  });
  const creative=createCreativeDirector({
    dataDir:dir, getNetwork:get, change, getLocks:()=>state.locks||[],
    renderer, factory, library:(query,body,scopes)=>openLibrary()(query,body,scopes), forge, assets,
    getSettings:settings?.getSettings, getCatalog:settings?.getCatalog, env:process.env,
    swarmRuntime: settings?.swarmRuntime || null,
  });
  async function route(req,res,url,viewer=false) {
    const p=url.pathname, post=req.method==='POST';
    const reply=(data,status=200)=>send(res,status,data);
    const denied=()=>reply({error:'Not authorized'},403);
    const agent=!!req.headers.authorization;
    if(agent && (!process.env.TV_AGENT_TOKEN || req.headers.authorization!==`Bearer ${process.env.TV_AGENT_TOKEN}`)) return denied();
    const scopes=agent?(process.env.TV_AGENT_SCOPES||'').split(','):permissions;
    const operator=!viewer&&!agent;
    try {
      // Conversational Director API: operator or edit-scoped agent only; viewers denied.
      if(p.startsWith('/api/creative/')) {
        if(viewer) return denied();
        if(!(operator||(agent&&scopes.includes('edit')))) return denied();
        if(!['GET','POST','PATCH','DELETE'].includes(req.method)) return reply({error:'Method not allowed'},405);
        const hasBody=(req.headers['content-length']&&req.headers['content-length']!=='0')||req.headers['transfer-encoding'];
        if(['POST','PATCH'].includes(req.method)&&hasBody&&!req.headers['content-type']?.startsWith('application/json')) return reply({error:'JSON required'},415);
        const body=['GET','DELETE'].includes(req.method)?{}:await readBody(req);
        return await creative(req,isProgressPoll(req,url)?slimPoll(res):res,url,body);
      }
      if(!post && req.method!=='GET') return reply({error:'Method not allowed'},405);
      if(post && !req.headers['content-type']?.startsWith('application/json')) return reply({error:'JSON required'},415);
      const body=post?await readBody(req):{};
      if(!post && (p==='/api/tv/catalog'||(viewer&&p.startsWith('/assets/rizz/')))){
        if(!viewer)return reply(await assets.loadCatalog());
        const network=live();
        const ids=new Set([...network.stations.filter(s=>s.enabled).flatMap(s=>[...s.playlist,...scheduledIds(s)]),...viewerBranches(network).map(b=>b.episodeId)]);
        const rigs=network.episodes.filter(e=>ids.has(e.id)&&broadcastable(e)).flatMap(e=>e.rigs||[]).filter(Boolean);
        if(!rigs.length)return denied();
        const rel=decodeURIComponent(p.slice('/assets/rizz/'.length));
        let allowed=rigs.some(r=>[r.base,...Object.values(r.parts||{})].some(id=>rel.startsWith(`assets/characters/${id}/`)))||rel.startsWith('assets/shared/');
        if(!allowed){
          const catalog=await assets.loadCatalog(),selected={};
          for(const field of ['clothing','accessories']){
            const used=new Set(rigs.flatMap(r=>Object.values(r[field]||{}).map(v=>v.id||v)));
            selected[field]=(catalog[field]||[]).filter(item=>used.has(item.id));
            if(selected[field].some(item=>item.path===rel))allowed=true;
          }
          if(p==='/api/tv/catalog')return reply(selected);
        }
        if(!allowed||!rigPath(rel))return denied();
        try{const hit=await assets.fetchCached(rel);if(serveFile(res,hit.file,'private, max-age=3600'))return;}catch{}
        return reply({error:'Rig resource unavailable'},404);
      }
      if(p.startsWith('/api/ops/')) return await ops(req,res,url,body,operator);
      if(p.startsWith('/api/showrunner/')) return await showrunner(req,res,url,body,operator||scopes.includes('edit'));
      if(p.startsWith('/api/director/')) return await director(req,res,url,body,{operator,viewer,scopes,agent});
      if(p.startsWith('/api/hls/')) return await hls(req,res,url,body,operator||(!viewer&&scopes.includes('broadcast')));
      if(p.startsWith('/api/audience/')) {
        if(await audience(req,res,url,body,operator||(!viewer&&scopes.includes('moderate'))) || res.writableEnded) return;
        return reply({error:'Unknown audience route'},404);
      }
      if(!post && p==='/api/tv') {
        if(url.searchParams.get('since')===String(get().revision)) return reply({revision:get().revision});
        if(!viewer) return reply(url.searchParams.get('playout')==='1'?live():{...get(),...scheduledCuts(state,get().stations)});
        const network=live();
        const stations=network.stations.filter(s=>s.enabled);
        const branches=viewerBranches(network);
        const ids=new Set([...stations.flatMap(s=>[...s.playlist,...scheduledIds(s)]),...branches.map(b=>b.episodeId)]);
        const episodes=network.episodes.filter(e=>ids.has(e.id)&&broadcastable(e)).map(e=>e.editorial?{...e,editorial:{mode:e.editorial.mode}}:e);
        const {scheduledCuts: omitted, ...feed}=network;
        return reply({...feed,stations,episodes,branches,...scheduledCuts(state,stations,true)});
      }
      if(!post && p==='/api/tv/guide.xml') {
        const now=Date.now();
        return send(res,200,xmltv(live(),now,now+3600000),{'Content-Type':'application/xml; charset=utf-8'});
      }
      if(p==='/api/sound'||p.startsWith('/api/sound/')) {
        if(viewer) return denied();
        return await sound(req,res,url,post?body:{},{scopes,operator,agent});
      }
      if(viewer) return denied();
      if(p==='/api/tv/cuts') {
        if(!operator) return denied();
        if(!post) return reply(cutIndex(state,url.searchParams.get('episodeId'),url.searchParams.get('cutId')));
        const {action,episodeId,cutId,revision}=body;
        if(action==='restore') {
          const episode=findCut(state,episodeId,cutId).episode;
          change({revision,operations:[{type:'episode.save',episode}]},scopes,'operator');
        } else persist(publishCut(state,body,'operator'));
        return reply(cutIndex(state,episodeId));
      }
      if(post&&p==='/api/tv/harvest'){
        if(!scopes.includes('edit'))return denied();
        const ids=body.episodeIds;
        if(!Array.isArray(ids)||!ids.length||ids.length>100)throw Error('Choose 1–100 episode IDs');
        const sources=ids.map(id=>get().episodes.find(e=>e.id===id));
        if(sources.some(e=>!e?.stage))throw Error('Choose saved stage episodes');
        return reply(harvest(sources));
      }
      if(p==='/api/tv/library'){
        return reply((await openLibrary())(url.searchParams,post?body:null,scopes));
      }
      if(p==='/api/tv/forge' || p.startsWith('/api/tv/forge/')) {
        return await forge(req,res,url,post?body:{},scopes,reply);
      }
      if(post && ['/api/tv/stage','/api/tv/choreograph','/api/tv/coverage','/api/tv/apply'].includes(p)){
        if(!scopes.includes('edit'))return denied();
        const input=body.episode??get().episodes.find(e=>e.id===body.episodeId);
        if(!input)throw Error('Select an episode');
        const original=validateEpisode(input);
        let staged=toStage(original);
        if(p.endsWith('/choreograph'))staged=choreograph(staged,body.options);
        if(p.endsWith('/coverage'))staged=planCoverage(staged,body.options);
        if(p.endsWith('/apply')){
          const db=await openLibrary();
          if(!Array.isArray(body.selections)||!body.selections.length||body.selections.length>100)throw Error('Choose 1–100 published items');
          for(const {id,version,options} of body.selections){
            if(!id||!version)throw Error('Choose a resource ID and version');
            const [item]=db(new URLSearchParams({id,version})).items;
            if(!item)throw Error(`Missing published resource ${id}@${version}`);
            staged=applyItem(item,staged,options);
          }
        }
        const draft=validateEpisode(staged);
        if(!original.stage&&body.replace!==true)draft.id='stage-'+randomUUID();
        return reply({episode:draft,revision:get().revision,report:{from:original.stage?.version??'presenter',to:1,actors:draft.cast.length,scenes:draft.stage.scenes.length,lines:draft.lines.length,warnings:original.stage?[]:['The stage editor replaces desk framing with movable actors. Save a copy to keep both compositions.']}});
      }
      if(p==='/api/tv/presets'){
        const presets=state.presets||{revision:0,items:[]};
        if(!post) return reply(presets);
        if(!scopes.includes('edit')) return denied();
        if(body.revision!==presets.revision) return reply({error:'Preset library changed. Reload first.'},409);
        const updated={revision:presets.revision+1,items:normalizePresets(body.items)};
        persist({...state,presets:updated});return reply(updated);
      }
      if(p.startsWith('/api/autopilot/') && ['edit','render','schedule'].every(s=>scopes.includes(s))) return await autopilot(req,res,url,body);
      if(p==='/api/tv/revisions') {
        if(post) persist(revise(state,body,scopes,agent?'agent':'operator'));
        const key=url.searchParams.get('key');
        if(!key) return reply(revisionIndex(state));
        const snapshot=state.snapshots?.find(s=>s.key===key);
        return snapshot?reply(snapshot):reply({error:'Unknown snapshot'},404);
      }
      if(p==='/api/tv/season' && post) {
        const template=get().episodes.find(e=>e.id===body.episodeId);
        if(!template) return reply({error:'Unknown episode'},404);
        return reply(expandSeason(template,body.plan,get().episodes));
      }
      if(p==='/api/tv' && post){
        if(Array.isArray(body.operations)&&body.operations.some(op=>op?.episode?.resources?.length))await openLibrary();
        return reply(change(body,scopes,agent?'agent':'operator'));
      }
      if(p==='/api/tv/history') return reply(state.history);
      if(p==='/api/recipes') return reply(recipes);
      if(p==='/api/tv/commands') return reply({version:1,commands,branching,scopes,library:'/api/tv/library',forge:{endpoint:'/api/tv/forge',run:'POST /api/tv/forge/run',approve:'POST /api/tv/forge/approve',cancel:'POST /api/tv/forge/cancel',status:'GET /api/tv/forge/status?id=…',presets:'GET /api/tv/forge/presets',guide:'docs/asset-forge.md'},stage:{preview:'POST /api/tv/stage (non-writing migration preview; returns a new stage ID unless replace:true)',apply:'POST /api/tv/apply',coverage:'POST /api/tv/coverage',strategies,choreograph:'POST /api/tv/choreograph',interactions,example:sparseStageExample},transaction:{endpoint:'POST /api/tv',preview:'Add preview:true to run revision, lock, pin and playlist checks without persisting; resend without preview to commit.'},animation:{catalog:'/api/tv/catalog',stockClips,gestures,generate:'POST /api/tv/motion',example:{gesture:'wave',id:'hello',name:'Hello',side:'right',duration:2,loop:false,intensity:.8}},sound:{endpoint:'/api/sound',status:'GET /api/sound/status',catalog:'GET /api/sound/catalog',recipes:'GET /api/sound/recipes',preview:'GET /api/sound/preview/{recipeId}.wav',mix:'POST /api/sound/mix (render scope)',apply:'POST /api/sound/apply (edit scope)',derive:'POST /api/sound/derive (edit scope)',voice:'disabled',guide:'docs/sound-integration.md'}});
      if(post&&p==='/api/tv/motion')return scopes.includes('edit')?reply(generateMotion(body)):denied();
      if(!post && ['/api/tv/storyboard.png','/api/tv/frame.png','/api/tv/captions.srt'].includes(p)) {
        if(!scopes.includes('render')) return denied();
        const episode=resolveEpisode(url.searchParams.get('episodeId'),url.searchParams.get('cutId'));
        const station=get().stations.find(s=>s.id===url.searchParams.get('stationId'));
        if(!episode||!station) return reply({error:'Select episode and station'},400);
        const options={};
        for(const key of ['start','end'])if(url.searchParams.has(key))options[key]=Number(url.searchParams.get(key));
        if(url.searchParams.has('preset'))options.preset=url.searchParams.get('preset');
        plan(episode,station,options);
        if(p.endsWith('.srt')) return send(res,200,subtitles(episode,options),{'Content-Type':'application/x-subrip','Content-Disposition':'attachment; filename="captions.srt"'});
        const image=p.endsWith('/frame.png')?await renderer.frame(episode,station,Number(url.searchParams.get('t')),options):await renderer.storyboard(episode,station);
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});
        return res.end(image);
      }
      if(p==='/api/tv/jobs') {
        if(!scopes.includes('render')) return denied();
        if(!post) return reply(await renderer.list());
        if(body.cancel) {await renderer.cancel(body.cancel);return reply(await renderer.list());}
        const episode=resolveEpisode(body.episodeId,body.cutId);
        const station=get().stations.find(s=>s.id===body.stationId);
        if(!episode||!station) return reply({error:'Select episode and station'},400);
        if(!broadcastable(episode)) return reply({error:'Editorial review required'},400);
        const renderOptions = { audioDefaults: true, voiceEnabled: false, ...(body.options || {}) };
        return reply(await renderer.submit(episode,station,renderOptions,body.cutId),202);
      }
      if(!post && p.startsWith('/api/tv/media/')) {
        if(!scopes.includes('render')) return denied();
        const media=await renderer.file(p.slice('/api/tv/media/'.length));
        if(!media) return reply({error:'Not ready'},404);
        res.writeHead(200,{'Content-Type':'video/mp4','Content-Disposition':'attachment; filename="episode.mp4"'});
        return fs.createReadStream(media).on('error',()=>res.destroy()).pipe(res);
      }
      if(p.startsWith('/api/factory/') && (operator || ['render','schedule'].every(scope=>scopes.includes(scope)))) return await factory(req,res,url,body);
      if(p.startsWith('/api/universe/') && scopes.includes('continuity')) return await universe.handle(req,res,url,body);
      if(!operator) return denied();
      if(p.startsWith('/api/voice/')) return await voice(req,res,url,body);
      return reply({error:'Not found'},404);
    } catch(error) {
      if(!res.headersSent) reply({error:error.message},error.status||400); else res.end();
    }
  }
  route.close=()=>audience.close?.();
  return route;
}
