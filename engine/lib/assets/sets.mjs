// Reusable sets and backdrops harvested from every production.
// Vector sets give make(opts); procedural ones give draw(k, opts). Both work with place(k, id).
import { art } from './sets-kit.mjs';
import films from './sets-films.mjs';
import ads from './sets-ads.mjs';
import * as SS from '../substandard-art.mjs';
import * as S2 from '../substandard-art2.mjs';
import * as S3 from '../substandard-art3.mjs';
import * as CO from '../shows/carry-on/world.mjs';
import * as CO1 from '../shows/carry-on/ep1-art.mjs';
import * as CO3 from '../shows/carry-on/ep3-art.mjs';
import * as CO4 from '../shows/carry-on/ep4-art.mjs';
import * as DW from '../shows/dead-weight/world.mjs';
import * as DW1 from '../shows/dead-weight/ep1-art.mjs';
import * as DW2 from '../shows/dead-weight/ep2-art.mjs';
import * as DW3 from '../shows/dead-weight/ep3-art.mjs';
import * as DW4 from '../shows/dead-weight/ep4-art.mjs';
import * as HL from '../shows/human-in-the-loop/world.mjs';
import * as HL1 from '../shows/human-in-the-loop/ep1-art.mjs';
import * as HL2 from '../shows/human-in-the-loop/ep2-art.mjs';
import * as HL3 from '../shows/human-in-the-loop/ep3-art.mjs';
import * as HL4 from '../shows/human-in-the-loop/ep4-art.mjs';
import * as NA from '../shows/nobody-asked/world.mjs';
import * as NA2 from '../shows/nobody-asked/ep2-art.mjs';
import * as NA4 from '../shows/nobody-asked/ep4-art.mjs';
import { createBackdrop } from '../conv-art.mjs';

const sub = 'lib/substandard-art.mjs', sub2 = 'lib/substandard-art2.mjs', sub3 = 'lib/substandard-art3.mjs';
const world = (show) => `lib/shows/${show}/world.mjs`;
const ep = (show, n) => `lib/shows/${show}/ep${n}-art.mjs`;
const CARRY = 'carry-on', DEAD = 'dead-weight', HUMAN = 'human-in-the-loop', NOBODY = 'nobody-asked';
// Scene backdrops composed by the conversation art generator; lighting may be day, night, dusk...
const scene = (name, description, tags, request) => art(name, description, tags, 'lib/conv-art.mjs', (opts) => createBackdrop({ ...request, ...opts }));

const shows = [
  art('submarine torpedo bay', 'Riveted bay with torpedoes, hatches and gauges (alarm, open3).', 'submarine interior military navy', sub, (o) => SS.bay(o)),
  art('submarine broom closet', 'Cramped pipe-lined broom closet with a bare bulb.', 'closet interior cramped submarine janitor', sub, () => SS.closet()),
  art('confession spotlight', 'Dark pipe room with one hard spotlight for talking heads or interrogations.', 'interview interrogation spotlight dark', sub, () => SS.interview()),
  art('sonar console close', 'Glowing sonar scope filling a dark console.', 'sonar radar screen control dark', sub, () => SS.sonar()),
  art('captains quarters', 'Wood-panelled cabin with portholes and a framed photo.', 'cabin ship wood interior cosy', sub2, () => S2.quarters()),
  art('sonar room', 'Teal control room around a big sonar (on:false for dead).', 'control room radar submarine interior', sub2, (o) => S2.sonarRoom(o.on ?? true)),
  art('underwater ocean', 'Teal sea with light shafts (deep:true for the abyss).', 'ocean underwater sea water exterior', sub2, (o) => S2.ocean(o.deep)),
  art('submarine observation window', 'Brass-framed panoramic window onto the sea.', 'window aquarium submarine lounge', sub3, () => S3.gallery()),
  art('grease trap corner', 'Grim basement corner with pipes and a grease trap.', 'basement kitchen pipes grim interior', sub3, () => S3.trap()),

  art('organisation office', 'Beige open office with org chart, blinds and water cooler.', 'office work beige interior', world(CARRY), () => CO.office()),
  art('airport terminal', 'Departures hall with check-in desks and a plane outside.', 'airport departures travel interior', world(CARRY), () => CO.terminal()),
  art('customs hall', 'Green and red customs doors.', 'customs border airport doors', world(CARRY), () => CO.customs()),
  art('baggage carousel', 'Grey reclaim hall with an empty belt.', 'airport luggage reclaim belt', world(CARRY), () => CO.carousel()),
  art('airliner cabin', 'Economy cabin with seat backs and oval windows.', 'plane cabin flight interior', world(CARRY), () => CO.cabin()),
  art('night loading dock', 'Dark warehouse with a roller door, crates and one lamp.', 'warehouse dock crates night heist', world(CARRY), () => CO.warehouse()),
  art('records archive', 'Floor-to-ceiling shelves of files.', 'archive files shelves library', ep(CARRY, 1), () => CO1.archive()),
  art('homecoming cottage', 'Warm cottage living room with bunting and a stove.', 'home living room cosy cottage party', ep(CARRY, 1), () => CO1.cottage()),
  art('twilight garden', 'Dusk garden with a lit house and moon.', 'garden night house suburb exterior', ep(CARRY, 1), () => CO1.garden()),
  art('lily pond evening', 'Meadow pond under an evening sky.', 'pond park nature dusk exterior', ep(CARRY, 1), () => CO1.pond()),
  art('training video backdrop', 'Eighties corporate-video gradient with floating shapes.', 'retro 80s video abstract', ep(CARRY, 1), () => CO1.videoSet()),
  art('cotton reel wall', 'Shop wall of coloured reels.', 'shop haberdashery colourful shelves', ep(CARRY, 1), () => CO1.ribbonWall()),
  art('tropical arrivals', 'Sunny arrivals hall with palms and sea through the windows.', 'beach tropical airport holiday palms', ep(CARRY, 3), () => CO3.abroad()),
  art('call centre desk', 'Peach-striped helpline office with trophies and a calls-waiting board.', 'office helpline call centre interior', ep(CARRY, 3), () => CO3.callDesk()),
  art('staff kitchenette', 'Small break-room kitchen with a washing-up rota.', 'kitchen break room office interior', ep(CARRY, 4), () => CO4.kitchenette()),
  art('night bus stop', 'Lit shelter on an empty night street.', 'bus stop street night city exterior', ep(CARRY, 4), () => CO4.busStop()),
  art('lost property office', 'Shelves of unclaimed oddities (night).', 'lost property shelves counter interior', ep(CARRY, 4), (o) => CO4.lostProperty(o.night)),

  art('space station module', 'White station interior with hatch and cables (plants, alarm).', 'space station interior scifi', world(DEAD), (o) => DW.module(o)),
  art('station cupola', 'Multi-pane station window over Earth.', 'space window earth orbit', world(DEAD), () => DW.cupola()),
  art('airlock', 'Station airlock with suits and a big hatch (open).', 'space door hatch spacesuit scifi', world(DEAD), (o) => DW.airlock(o)),
  art('orbital exterior', 'Station hull and solar panels above Earth (station:false for bare space).', 'space earth station exterior', world(DEAD), (o) => DW.exterior(o)),
  art('mission control', 'Dim ground-control room of screens.', 'control room screens nasa war room', world(DEAD), () => DW.ground()),
  art('station galley', 'Orbital kitchen with lockers, menu and supply hatch (hatch, menu).', 'space kitchen canteen interior', ep(DEAD, 1), (o) => DW1.galley(o)),
  art('space museum gift shop', 'Museum hall with a rocket and souvenir shelves.', 'museum shop rocket interior', ep(DEAD, 1), () => DW1.museum()),
  art('space washroom', 'Station toilet compartment with warning lamp (shut, hose, go).', 'toilet bathroom space interior', ep(DEAD, 2), (o) => DW2.loo(o)),
  art('spinning earth window', 'Cupola view with Earth wheeling past (phase, speed).', 'space window spinning dizzy', ep(DEAD, 2), (o) => DW2.rollingWindow(o.phase, o.speed)),
  art('station hull', 'Close on the outside hull and solar array (roll, angle).', 'spacewalk hull exterior space', ep(DEAD, 3), (o) => DW3.hull(o)),
  art('sunrise hallway', 'Wallpapered hallway with an open front door full of daylight.', 'hallway home door morning interior', ep(DEAD, 3), () => DW3.hallway()),
  art('soup store room', 'Dark racking full of labelled crates.', 'storage warehouse shelves crates dark', ep(DEAD, 4), () => DW4.store()),
  art('neptune parking', 'Blue gas giant with a parking sign.', 'planet neptune space sign', ep(DEAD, 4), () => DW4.neptune()),

  art('tech reception', 'Airy startup lobby with desk, plant and sofa.', 'lobby reception office startup interior', world(HUMAN), () => HL.lobby()),
  art('open plan office', 'Rows of desks and monitors (crooked).', 'office desks startup work interior', world(HUMAN), (o) => HL.openplan(o)),
  art('evaluation test room', 'Clinical room with a one-way mirror.', 'lab interview mirror room clinical', world(HUMAN), () => HL.testroom()),
  art('startup canteen', 'Snack wall, kombucha taps and counter.', 'canteen cafe kitchen office interior', world(HUMAN), () => HL.canteen()),
  art('launch auditorium', 'Dark keynote stage with a big screen (screen: rows of [text,size,colour]).', 'auditorium keynote stage screen conference', world(HUMAN), (o) => HL.auditorium(o)),
  art('interview waiting room', 'Peach room with round window and rug.', 'interview waiting room interior calm', ep(HUMAN, 1), () => HL1.interviewRoom()),
  art('tilting office floor', 'Open-plan office on separate floor slabs that tilt (angles, night).', 'office slanted surreal desks', ep(HUMAN, 2), (o) => HL2.floor(o.angles, o)),
  art('meeting room', 'Conference room with slide screen and plans (slide: three lines).', 'meeting boardroom office presentation', ep(HUMAN, 2), (o) => HL2.meeting(o)),
  art('glory rays', 'Teal radiant burst for a moment of triumph.', 'abstract rays glory backdrop', ep(HUMAN, 2), () => HL2.glory()),
  art('monitoring booth', 'Night-shift booth with a screen, cups and a counter board (late).', 'booth security night office', ep(HUMAN, 3), (o) => HL3.booth(o.late)),
  art('lift interior', 'Plain elevator with handrail.', 'elevator lift interior', ep(HUMAN, 3), () => HL3.lift()),
  art('autumn yard', 'Bare trees and fallen leaves outside an exit door.', 'autumn outdoor trees door exterior', ep(HUMAN, 3), () => HL3.outside()),
  art('backstage', 'Brick backstage with sandbags and teal curtain.', 'backstage theatre curtain interior', ep(HUMAN, 4), (o) => HL4.backstage(o.kind)),
  art('dark auditorium house', 'Unlit theatre seen from the stage with exit signs.', 'theatre audience dark empty', ep(HUMAN, 4), () => HL4.house()),

  art('podcast studio', 'Purple home studio with on-air sign and egg-box walls (air).', 'podcast studio radio night interior', world(NOBODY), (o) => NA.studio(o)),
  art('laundromat', 'Row of washers under strip lights (night).', 'laundry laundromat washers interior', world(NOBODY), (o) => NA.laundromat(o)),
  art('night high street', 'Lit laundry shopfront, flats and lamp post.', 'street city night shop exterior', world(NOBODY), () => NA.street()),
  art('bingo hall stage', 'Red-curtained community stage with bingo board.', 'stage bingo hall curtain show', world(NOBODY), () => NA.hall()),
  art('audience seats', 'Darkened rows of seats (seats).', 'audience theatre seats dark', world(NOBODY), (o) => NA.audience(o.seats)),
  art('back yard washing line', 'Brick back wall, door, washing line and garden lamps by day.', 'yard garden brick house day exterior', ep(NOBODY, 2), () => NA2.yard()),
  art('charity shop corner', 'Shirt rail and folding table in soft light.', 'shop laundry clothes interior', ep(NOBODY, 2), () => NA2.corner()),
  art('velvet talk show set', 'Grand green interview set with trophies and city window (night, lit).', 'talk show studio luxury interview', ep(NOBODY, 4), (o) => NA4.velvet(o)),
  art('theatre wings', 'Side of stage with curtain, ropes and posters.', 'wings backstage theatre curtain', ep(NOBODY, 4), () => NA4.wings()),
  art('village hall seating', 'Rows of red chairs facing double doors (open).', 'hall seats chairs doors interior', ep(NOBODY, 4), (o) => NA4.house(o)),
  art('hall from the stage', 'The dim hall seen past the stage lip.', 'hall audience dim theatre', ep(NOBODY, 4), () => NA4.front()),
  art('moonlit bedsit', 'Striped-wallpaper upstairs room with moon window and lamp.', 'bedroom flat night interior home', ep(NOBODY, 4), () => NA4.upstairs()),
];

const generated = [
  scene('courtroom', 'Judge’s bench and panelled walls.', 'court trial law interior', { description: 'courtroom trial with a judge' }),
  scene('moon surface', 'Grey lunar ground under black sky.', 'moon space lunar exterior', { description: 'on the surface of the moon' }),
  scene('spaceship bridge', 'Starship flight deck with windows and consoles.', 'spaceship bridge scifi cockpit', { description: 'starship bridge' }),
  scene('press room', 'Newsroom press conference backdrop.', 'news press media briefing', { description: 'press conference newsroom' }),
  scene('library hall', 'Tall bookshelves and reading room.', 'library books study interior', { location: 'library' }),
  scene('diner restaurant', 'Booths, counter and pendant lamps.', 'restaurant diner food interior', { location: 'restaurant' }),
  scene('shopping street', 'Storefront row with signs.', 'street shops town day exterior', { location: 'street' }),
  scene('city park', 'Park with trees and path.', 'park trees outdoor day exterior', { location: 'street', description: 'a walk in the park' }),
  scene('home kitchen', 'Cabinets, window and counter.', 'kitchen home cooking interior', { location: 'kitchen' }),
  scene('coffee shop', 'Cafe counter with espresso gear.', 'cafe coffee shop interior', { location: 'cafe' }),
  scene('classroom', 'Chalkboard and desks.', 'school classroom lesson interior', { location: 'classroom' }),
  scene('apartment lounge', 'Comfortable flat living room.', 'apartment living room sofa interior', { location: 'apartment' }),
  scene('banquet ballroom', 'Formal hall set for a gala.', 'banquet ballroom party wedding interior', { location: 'banquet' }),
  scene('detective office', 'Private-eye office with desk and blinds.', 'detective noir office interior', { location: 'detective-office' }),
];

export default [...shows, ...films, ...ads, ...generated];
