import {generateMotion, normalizeMotion, assetId} from './motions.mjs';

// Seconds from the first return, shared by the live shot and reconstruction.
const returns=[[0,845],[1,635],[1.7,845],[2.4,635],[3,845]];
const slide=(start)=>returns.map(([at,x])=>[start+at,x]);

const company = [
  ['marnie','Marnie Bell','Owner'], ['milo','Milo Calloway','Server'],
  ['verity','Verity Vane','Reporter'], ['nana','Nana Saffron','Regular'],
  ['gull','Gideon Gull','Regular'], ['crumb','Lachlan Crumb','Inspector']
];

// Compile director's beats to ordinary editable network data. Paths below are
// relative to the current cut, so trimming an earlier scene also moves the action.
function production(ids,id,title,kind) {
  const actors=company.map(([id,name,role],i)=>({id,name,role,rig:{base:assetId(ids[i]),fullBody:true}}));
  const motions=['point','shrug','celebrate','nod','bow'].map(gesture=>generateMotion({
    id:gesture,name:`Clam • ${gesture}`,gesture,intensity:.8,duration:gesture==='nod'?1.6:2.4
  }));
  const scenes=[], lines=[], cues=[], markers=[];
  motions.push(normalizeMotion({id:'signal',name:'Clam • two return signals',duration:4,loop:false,
    keys:[[0,-10],[.1,24],[.22,0],[.39,-10],[.48,24],[.62,0],[1,0]]
      .map(([at,head_angle])=>({at,head_angle}))}));
  let time=0, scene;
  function cut(id,name,location,lighting='day') {
    markers.push({time,label:name});
    scene={id,name,location,lighting,placements:[],props:[]};
    scenes.push(scene);
  }
  function path(points) {
    return points.map(([offset,x,y])=>({at:time+offset,x,y}));
  }
  function place(actorId,x,points=[],length) {
    scene.placements.push({actorId,x,y:565,flip:x>640,start:time,
      ...(length?{end:time+length}:{}),...(points.length?{path:path(points)}:{})});
  }
  function prop(id,kind,x,y,label,scale=1) {
    scene.props.push({id,kind,x,y,scale,...(label?{label}:{}),...(kind==='mic'?{z:610}:{})});
  }
  function cup(x,points=[]) {
    const y=412; // highlight on the 1.3x counter at y=625
    scene.props.push({id:'prize',kind:'cup',x,y,start:time,z:700,color:'#ef3349',scale:1.4,
      ...(points.length?{path:path(points.map(([offset,x])=>[offset,x,y]))}:{})});
  }
  function cue(type,duration,title,detail) {cues.push({type,start:time,duration,title,detail});}
  function beat(duration,actorId,text,motion,focus=actorId,zoom=1.35,others={}) {
    const performances=motion?{...others,[actorId]:motion}:others;
    const speaker=actors.findIndex(a=>a.id===actorId);
    lines.push({duration,actorId,speaker,text,sceneId:scene.id,performances,
      clips:actors.map(a=>performances[a.id]??'idle'),...(actorId?{}:{silent:true}),
      ...(focus?{shot:'auto',focus:focus.split(' '),zoom}:{shot:'wide'})});
    time+=duration;
  }
  function mute(duration,note,focus=null,zoom=1,performances={}) {
    beat(duration,null,note,null,focus,zoom,performances);
  }
  return {cut,place,prop,cup,cue,beat,mute,episode:{id,title,kind,editorial:{mode:'fiction'},
    cast:actors.map(a=>a.name),rigs:actors.map(a=>({...a.rig})),motions,lines,cues,markers,
    stage:{version:1,actors,scenes}}};
}

function reopening(ids) {
  const {episode,cut,place,prop,cup,cue,beat,mute}=production(ids,'dizzy-reopening',
    'The Dizzy Clam Grand Reopening','comedy');
  cut('preview','Cold open • table for one','restaurant');
  place('marnie',420); place('milo',865);
  prop('seat','chair',640,567);
  beat(4,'marnie','Milo, why is that chair still warm?','point',null);
  beat(3,'milo','I sat down.','nod');
  mute(2,'Marnie stares at the chair.','marnie seat',1.25);
  beat(4,'milo','Sorry. It won’t happen again.','bow');
  cue('bumper',5,'THE DIZZY CLAM','Grand Reopening');
  mute(5,'Title over the empty chair.','seat',1.5);

  cut('news','Signal News • the offer','studio');
  place('verity',620); prop('desk','counter',620,580); prop('deskMic','mic',745,418);
  cue('lower-third',4,'VERITY VANE','Signal News • Lantern Bay');
  mute(4,'Verity greets the morning audience.',null,1,{verity:'wave'});
  beat(5,'verity','After passing inspection, the Dizzy Clam reopens at noon.','nod');
  beat(5,'verity','The first customer gets free lunch every Friday.','point');
  beat(3,'verity','For life.','nod','verity',1.55);
  beat(5,'verity','I’ll report from the line. Strictly as a professional.','shrug');

  cut('line','Pier 9 • the queue','street');
  place('nana',400); place('gull',715); place('verity',1380,[[4,1030,565]]);
  prop('door','sign',160,455,'NOON');
  beat(4,'verity','How long have you been here?','walk',null,1,{nana:'wave'});
  beat(5,'gull','Since dawn. Nana was here when I tied up.','point','nana gull',1.12);
  beat(4,'nana','I slept on the step.','nod');
  beat(4,'verity','For a cup of chowder?','shrug');
  beat(5,'nana','For a chair. Has Milo put it out yet?','point');
  beat(4,'gull','Remember the plan. After you.','bow','gull nana',1.18);
  beat(3,'nana','After YOU.','bow','gull nana',1.18);
  mute(3,'A courtly stalemate.',null,1,{gull:'bow',nana:'bow',verity:'shrug'});

  cut('brief','Before service • the rules','restaurant');
  place('marnie',330); place('milo',690); place('crumb',1040);
  prop('menu','sign',490,420,'OPEN');
  cup(760);
  beat(5,'marnie','First customer to claim that red cup wins.','point',null);
  beat(4,'milo','How do we remember who won?','shrug','prize',1.7);
  beat(5,'marnie','Paint their name on it. Hang it above the stove.','celebrate');
  beat(4,'crumb','Away from the flame, please.','point');
  beat(5,'marnie','At twelve sharp I want a photo for the paper.','nod');
  beat(4,'milo','Can we do twelve fifteen?','shrug');
  beat(3,'marnie','Why?','nod');
  beat(5,'milo','That’s when I finish watching everybody eat.','bow');
  beat(4,'crumb','Is that your lunch break?','point','milo crumb',1.15);
  beat(3,'milo','Lunch adjacent.','shrug');

  cut('relay','Noon • the red cup relay','restaurant');
  place('marnie',160); place('milo',420); place('nana',670); place('gull',920);
  place('verity',1380,[[3,1150,565]]);
  prop('rail','counter',675,625,null,1.3);
  cue('explainer',3,'12:00','The first customer');
  mute(3,'Verity hurries into frame.',null,1,{verity:'walk',marnie:'point',milo:'wave',gull:'bow'});
  beat(2,'marnie','Doors open! Smile, Nana!','point',null,1,{milo:'celebrate',gull:'bow',verity:'wave'});
  mute(2,'Nana hesitates.','nana',1.45,{nana:'shrug'});
  cup(490,[[1,490],[3,635],[4,635],[5.5,845],...slide(7)]);
  beat(3,'milo','One lifetime. Enjoy.','point','milo nana',1.18);
  mute(3,'Nana slides the cup to Gideon.','nana gull',1.2,{nana:'point'});
  mute(4,'Back. Forth. Back. Forth.', 'nana gull',1.28,{gull:'point',nana:'signal'});
  beat(3,'marnie','Who won?','shrug');
  beat(3,'verity','The table. It’s crooked.','nod','prize',1.65);
  beat(4,'marnie','Again? We just fixed it!','point','marnie milo',1.2);
  beat(4,'gull','No. I’m second. Always have been.','bow');
  beat(5,'nana','And I’m saving my place for somebody.','nod','nana milo',1.2);
  beat(4,'verity','I could take it. For the story.','wave');
  mute(3,'Everyone objects at once.',null,1,{nana:'point',gull:'point',marnie:'shrug',verity:'bow'});
  beat(4,'verity','We’ll be right back.','nod');

  cut('spot','Commercial • Level Best','park');
  place('gull',380); prop('pack','box',835,492,'LEVEL BEST',1.6);
  cue('bumper',3,'LEVEL BEST','A fictional commercial');
  mute(3,'Sponsor ident.');
  beat(4,'gull','Does your dinner come to you?','wave',null);
  beat(5,'gull','Slip a Level Best wedge under the short leg.','point','pack',1.5);
  beat(4,'gull','Now your peas stay put.','nod');
  beat(3,'gull','So do your guests.','shrug');
  cue('explainer',3,'LEVEL BEST','Also available in extra short.');
  mute(3,'Pack shot.','pack',1.4);

  cut('reveal','The reservation • empty chair','restaurant');
  place('marnie',210); place('milo',470); place('nana',820); place('crumb',1100);
  prop('saved','chair',642,566);
  cup(752);
  beat(4,'marnie','Nana. Who are we waiting for?','point',null);
  beat(4,'nana','The boy who warms my chair.','nod','nana saved',1.25);
  beat(5,'nana','Every Friday he sits here till my bus pulls up.','point');
  beat(5,'milo','It’s metal. You’ve got a bad hip.','shrug');
  beat(5,'nana','Then you jump up and give me your lunch.','nod');
  mute(3,'Hold on Marnie, not the chair.','marnie',1.5);
  beat(4,'marnie','I thought you ate in the kitchen.','bow');
  beat(4,'milo','I taste things.','shrug');
  beat(3,'nana','Name one.','point');
  beat(3,'milo','Steam.','nod');
  beat(5,'crumb','Your sign says customer. Can he order?','point','crumb nana',1.15);
  beat(4,'marnie','He’s on the clock.','shrug');
  beat(3,'crumb','Whose clock?','point');

  cut('break','Lunch • change of shift','restaurant');
  place('marnie',320); place('milo',610); place('nana',900);
  prop('breakSign','sign',1090,440,'BREAK');
  prop('rail','counter',675,625,null,1.3);
  cup(828,[[11.8,828],[13,735],[14,675]]);
  beat(4,'marnie','Milo. Take half an hour.','nod',null);
  beat(4,'milo','Who’s going to wait on me?','shrug');
  beat(3,'marnie','I am.','bow');
  mute(4,'Nana passes the prize to Milo.','nana milo',1.2,{nana:'point',milo:'celebrate'});
  beat(5,'milo','Then I’ll have the chowder. Two spoons.','nod');
  beat(4,'nana','My hip’s fine today.','wave','nana milo',1.22);
  beat(4,'milo','The other one’s for the cook.','point','milo marnie',1.2);
  mute(3,'Marnie accepts.','marnie',1.45,{marnie:'nod'});

  cut('tag','Tag • late edition','street','dusk');
  place('verity',410); place('gull',915,[[9,915,565],[13,1400,565]],13);
  beat(5,'verity','Milo wins free Friday lunches for life!','celebrate',null);
  beat(4,'verity','Gideon, what did you get?','point',null);
  beat(4,'gull','A chair.','walk',null);
  beat(4,'verity','Still warm?','shrug');
  cue('explainer',6,'WHAT SHOULD AIR NEXT?','The cup investigation or a reopening encore? Vote on Watch.');
  mute(6,'Audience choice.');
  cue('credits',6,'THE DIZZY CLAM','Marnie Bell • Milo Calloway • Nana Saffron');
  mute(6,'Restaurant company.');
  cue('credits',5,'LANTERN BAY','Verity Vane • Gideon Gull • Lachlan Crumb');
  mute(5,'Pier 9 company.',null,1,{verity:'wave'});
  return episode;
}

function investigation(ids) {
  const {episode,cut,place,prop,cup,cue,beat,mute}=production(ids,'dizzy-field-notes',
    'Field Notes: The Traveling Cup','documentary');
  cut('after','Pier 9 • after hours','street','night');
  place('verity',445);
  cue('bumper',4,'FIELD NOTES','The Traveling Cup • A fictional investigation');
  mute(4,'After closing time.');
  beat(6,'verity','At noon a red cup changed direction four times.','point',null);
  beat(6,'verity','I blamed a crooked table. Tonight we tested that idea.','nod');

  cut('test','Experiment • hands clear','restaurant','night');
  place('crumb',400); place('verity',890);
  prop('rail','counter',675,625,null,1.3); cup(675);
  beat(5,'crumb','Same counter. Same hot chowder. No wedge.','point',null);
  mute(5,'Observe the untouched cup in real time.','crumb prize verity',1.18);
  beat(6,'verity','Five seconds without a slide. What does that tell us?','shrug');
  beat(6,'crumb','Only that it stayed put tonight. Try the witnesses.','nod');

  cut('demo','Reconstruction • the signal','restaurant','night');
  place('nana',670); place('gull',920);
  prop('replayRail','counter',675,625,null,1.3);
  cue('lower-third',4,'RECONSTRUCTION','Nana Saffron and Gideon Gull');
  mute(4,'Two witnesses, same positions relative to each other.');
  beat(6,'nana','We wanted Milo to win. I’d give Gideon a signal.','point');
  cup(635,[[2,635],[3.5,845],...slide(5)]);
  beat(5,'gull','One nod meant pass it back.','nod','nana gull',1.2);
  mute(5,'Demonstration: the double nod.','nana gull',1.2,{nana:'signal',gull:'point'});
  beat(5,'gull','She nods twice. Always has.','shrug');
  beat(4,'nana','I’m polite.','nod');

  cut('record','Correction • morning edition','studio');
  place('verity',620); prop('desk','counter',620,580);
  beat(6,'verity','Their accounts agree. Our replay can’t prove intent.','nod');
  beat(5,'verity','I retract my allegation against the table.','bow');
  cue('credits',5,'FIELD NOTES','Reporting: Verity Vane • Test: Lachlan Crumb');
  mute(5,'End credit.');
  return episode;
}

export function dizzy(ids) {
  if(!Array.isArray(ids)||ids.length!==company.length||new Set(ids).size!==company.length)
    throw new Error('Dizzy Clam needs six distinct rig IDs');
  return [reopening(ids),investigation(ids)];
}
