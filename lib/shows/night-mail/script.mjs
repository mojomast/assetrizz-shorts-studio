// One clock, two ways across the storm. The two detours meet on the same cut.
// Named beats are shared by the score, the motion paths and the ballot.
import {timing} from '../kit.mjs';
export const clock={open:92,resolve:104,join:136,end:300};
export const slug='night-mail';
export const routes=['high','low'];
export const castNames={m:'Mira',p:'Pip',e:'Ellis'};
// label, set, speaker (blank = visual beat), relative seconds, line, framing, action
const hook=[
  ['chute','sort','',2.4,'','push'],
  ['bite','depot','m',2.8,'Pip. Why is my mail biting me?','left','surprised'],
  ['third','depot','p',3.6,'That letter has escaped the shredder three times.','right'],
  ['fourth','sort','',2.3,'','jolt'],
  ['count','depot','p',1.7,'Four.','right'],
  ['address','address','m',3.4,'To the one who waves back.','push'],
  ['zip','depot','p',3.1,'That is not a postal district.','wide'],
  ['flick','depot','',2.3,'','pair','think'],
  ['guess','depot','m',3.6,'I know a man who waves. Every night.','left','point'],
  ['title','title','',4.1,'','slow']
];
const depart=[
  ['depart','launch','',5.4,'','pan'],
  ['rule','cab','p',4.3,'At sunrise the seal breaks. All that light goes out.','right'],
  ['deadline','seal','m',3.4,'Then we deliver it before sunrise.','push'],
  ['where','cab','p',2.4,'To a waving man.','right'],
  ['chart','map','m',3.7,'Last light on the route. Needle Island.','slow'],
  ['wave','cab','m',3.9,'Every night I go by, he does this.','left','hello'],
  ['waveHold','cab','',2.4,'','pair','hello'],
  ['imitate','cab','p',2.8,'A mechanical fault in the wrist.','right'],
  ['reply','cab','m',3.6,'So I do it too. Just to be polite.','left','shrug'],
  ['approach','glide','',4.2,'','pan'],
  ['none','cab','m',2.8,'Where’s his light?','left','concerned'],
  ['report','cab','p',4.2,'The tower went automatic at midnight.','right'],
  ['last','cab','p',3.5,'The keeper leaves on the dawn ferry.','pair'],
  ['weather','thunder','',3.4,'','push'],
  ['storm','storm','p',3.5,'And the sky has developed a floor.','right'],
  ['brake','storm','m',2.6,'That’s a wall, Pip.','left','point'],
  ['tilt','storm','',1.7,'','jolt','brace'],
  ['correction','storm','p',2.1,'It moves.','right']
];
const choose=[
  ['vote','fork','m',4.2,'Over the lightning or under the islands?','wide'],
  ['recommend','fork','p',3.8,'I recommend the post office.','wide'],
  ['commit','fork','m',4,'Hold on to something expensive.','wide']
];
const high=[
  ['turn','climb','',3.6,'','pan'],
  ['expense','steep','p',3,'I am holding on to myself.','right'],
  ['up','steep','m',3.4,'Punch through. On three.','left','brace'],
  ['one','steep','m',1.6,'One.','pair','brace'],
  ['bolt','bolt','',2.3,'','jolt'],
  ['two','beyond','',4.2,'','pan'],
  ['stars','float','m',3.6,'Oh. You can see the whole sea.','left','warm'],
  ['floating','float','',3.3,'','wide','float'],
  ['account','float','p',3.9,'I’ll file the other two numbers as lost.','right'],
  ['descend','descent','',3.1,'','slow']
];
const low=[
  ['turn','dive','',3.6,'','pan'],
  ['expense','steep','p',3,'I am holding on to myself.','right'],
  ['up','steep','m',3.4,'Under the shelf. Kill the lamps.','left','brace'],
  ['one','steep','m',1.6,'Quiet.','pair','brace'],
  ['bolt','cave','',2.3,'','slow'],
  ['two','whales','',4.2,'','pan'],
  ['stars','float','m',3.6,'I thought sky whales were extinct.','left','warm'],
  ['floating','calf','',3.3,'','wide'],
  ['account','float','p',3.9,'Apparently they were just downstairs.','right'],
  ['descend','descent','',3.1,'','slow']
];
const arrival=[
  ['island','land','',4.3,'','pan'],
  ['knock','door','',2.4,'','push'],
  ['sorry','keeper','e',3.7,'Sorry. You’ve just missed the lighthouse.','right','shrug'],
  ['still','keeper','m',2.8,'It’s still here.','left','skeptical'],
  ['talk','keeper','e',3.6,'The bit that talks is leaving.','right','present'],
  ['delivery','handoff','m',3.7,'Special delivery for the one who waves back.','pair','present'],
  ['pause','ellis','',2.6,'','close','think'],
  ['gloves','ellis','e',3.1,'You wear the blue sleeves.','close','point-left'],
  ['yes','mira','m',2.2,'I do.','close','nod'],
  ['circle','ellis','e',3.6,'And you do that little circle at the end.','close','hello'],
  ['yard','keeper','m',3.7,'You can see that from all the way down here?','left','surprised'],
  ['sent','ellis','e',3.6,'Who do you think sent the letter?','close','warm'],
  ['return','address','',2.7,'','push'],
  ['waved','mira','m',3.4,'But you’re the one who waves back.','close','concerned'],
  ['first','keeper','e',2.8,'I wave first.','right','point-left'],
  ['same','keeper','m',2.5,'No, I wave first.','left','point'],
  ['ruling','keeper','p',4,'I am going to need a much larger form.','wide'],
  ['open','open','',3.6,'','slow']
];
const light=[
  ['read','note','e',3.5,'Dear blue sleeves.','slow'],
  ['firstnight','memory','e',4.3,'My first night up here, I lost the matches.','pan'],
  ['dark','memory','e',3.6,'Sat in the dark with my coat on.','slow'],
  ['saw','memoryCab','e',4.2,'Then a girl in a red train waved at the glass.','wide'],
  ['could','ellis','e',3.4,'She couldn’t possibly have seen me.','close','shy'],
  ['coat','memory','e',3.8,'I took my coat off. I stayed thirty years.','slow'],
  ['thank','note','e',3.3,'Thank you for my first night.','slow'],
  ['mom','mira','',2.8,'','close','think'],
  ['mother','mira','m',3.3,'That was my mum.','close','warm'],
  ['sleeves','mira','m',3.7,'I still have to roll up her sleeves.','close','bow'],
  ['circle2','keeper','e',3,'She did the circle too.','pair','hello'],
  ['sealbreak','window','',4.6,'','slow'],
  ['ribbon','ribbon','',4.3,'','pan'],
  ['alone','aurora','e',4,'What do you do on your first night off?','right','shrug'],
  ['offer','aurora','m',3.7,'How do you feel about the window seat?','left','present'],
  ['ride','together','',5,'','pan']
];
const tag=[
  ['aboard','aboard','p',3.3,'We do not carry passengers.','wide'],
  ['weigh','aboard','e',3.3,'How much to post me to the mainland?','right','present'],
  ['scan','aboard','',2.5,'','pair','think'],
  ['fragile','aboard','p',3,'Regular or fragile?','wide'],
  ['porcelain','aboard','e',2.3,'I’m sixty-eight.','right','deadpan'],
  ['stamp','post','',2.8,'','jolt'],
  ['reverse','goodbye','',3.8,'','wide','hello'],
  ['answer','answers','',4.5,'','slow'],
  ['credit','end','',3.6,'','wide'],
  ['black','black','',2,'','wide']
];
export function screenplay(route='high'){
  if(!routes.includes(route))throw Error('Unknown Night Mail route');
  const acts=[[hook,30],[depart,62],[choose,12],[route==='high'?high:low,32],[arrival,60],[light,73],[tag,31]];
  return timing(acts.map(([rows,length])=>[rows.map(([label,set,speaker,len,text,shot='wide',motion])=>[set,speaker||null,len,text,shot,{label,motion}]),length]));
}
