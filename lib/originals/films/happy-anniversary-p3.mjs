// THE TECH GUY: HAPPY ANNIVERSARY — Part 3 (5:00-7:30, 150s)
// Roses delivery, Kevin from Palo Alto's missing paragraph, confetti & broken mug, Barb from Chico's printed YouTube video.
import {defineFilm, clamp, mix, ease, rnd, TAU} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import * as A from './happy-anniversary-art.mjs';

const INK = '#1b2229';
const O = {stroke: INK, width: 3.5};
const TICKER = '  ★  HAPPY 15TH ANNIVERSARY LEO & BRENDA!  ★  CALL IN AT 1-888-TECH-GUY  ★  TODAY: SCROLLBARS, CTRL+Z & INKJET STREAMING  ★  VEIN ADVISORY: ELEVATED  ★  ';

const lines = [
  // 0-16s: Segment 3 Open (Roses Delivery)
  {from: 1.0,  to: 5.2,  who: 'leo',   text: "Welcome back to The Tech Guy! I'm Leo Lafenetre, still live."},
  {from: 5.5,  to: 9.5,  who: 'bex',   text: "Surprise, Leo! Roses from the station for you and Brenda!"},
  {from: 9.8,  to: 14.0, who: 'leo',   text: "So thoughtful, Bex. I'll set them right by my... legal mail."},
  {from: 14.2, to: 16.2, who: 'leo',   text: "Let's take line one!"},

  // 16-68s: Caller #5 — Kevin from Palo Alto
  {from: 17.5, to: 21.3, who: 'leo',   text: "Line one, you're live with Leo Lafenetre. Who's calling?"},
  {from: 21.6, to: 25.6, who: 'kevin', text: "Hey Leo! Kevin from Palo Alto! Happy fifteenth anniversary!"},
  {from: 25.9, to: 30.8, who: 'kevin', text: "You're my role model for marriage, home ownership, and balance!"},
  {from: 31.2, to: 35.4, who: 'leo',   text: "Thank you, Kevin. Balance is... easy when you own nothing."},
  {from: 35.7, to: 39.8, who: 'kevin', text: "Ha, classic Leo! Anyway, I'm writing my novel and I'm ruined!"},
  {from: 40.1, to: 44.2, who: 'kevin', text: "The whole first paragraph just vanished into thin air!"},
  {from: 44.6, to: 48.8, who: 'leo',   text: "Don't panic, Kevin. Look at the gray bar on the right edge."},
  {from: 49.1, to: 53.5, who: 'leo',   text: "You scrolled down three lines. Drag it up, or tap Ctrl+Z."},
  {from: 54.0, to: 58.0, who: 'kevin', text: "WHOA! There it is! You're a literal wizard, Leo!"},
  {from: 58.3, to: 62.6, who: 'kevin', text: "Give Brenda a huge hug from me tonight! Fifteen more years!"},
  {from: 63.0, to: 67.2, who: 'leo',   text: "I will pass along your warm wishes... via her attorney."},

  // 68-90s: Studio Confetti Mishap & Mug Breaks
  {from: 69.5, to: 73.2, who: 'bex',   text: "Hit the anniversary confetti cannon! Love is in the air!"},
  {from: 73.6, to: 77.6, who: 'leo',   text: "Oh, wonderful. Paper hearts inside my mechanical keyboard."},
  {from: 78.2, to: 82.0, who: 'leo',   text: "Just going to take a calm sip from my #1 Hubby mug..."},
  {from: 83.2, to: 86.6, who: 'leo',   text: "Ah. Structural failure. Right onto the decree."},
  {from: 86.9, to: 89.8, who: 'bex',   text: "Great energy, Leo! Ratings are soaring!"},

  // 90-150s: Caller #6 — Barb from Chico
  {from: 91.2, to: 94.4, who: 'leo',   text: "Line two, welcome to The Tech Guy. Go ahead."},
  {from: 94.7, to: 96.5, who: 'barb',  text: "Hi Leo, it's B—"},
  {from: 99.4, to: 103.8, who: 'barb', text: "—Barb from Chico! Happy 15th to you and Brenda!"},
  {from: 104.2, to: 108.0, who: 'leo', text: "Ha! Hello, Barb. My heart just rebooted. How can I help?"},
  {from: 108.4, to: 113.0, who: 'barb', text: "I printed out a YouTube video on my inkjet printer today."},
  {from: 113.3, to: 118.2, who: 'barb', text: "When I tap the paper with my finger, it refuses to play!"},
  {from: 123.2, to: 128.0, who: 'leo', text: "Paper is a wonderful medium, Barb, truly timeless."},
  {from: 128.3, to: 133.2, who: 'leo', text: "However, dead trees do not yet support streaming video."},
  {from: 133.6, to: 137.8, who: 'barb', text: "Oh! What if I double-click the triangle with a ballpoint?"},
  {from: 138.2, to: 142.8, who: 'leo', text: "Please step away from the pen, Barb, and use your browser."},
  {from: 143.2, to: 148.6, who: 'leo', text: "Quick break, folks! Don't go anywhere — I have nowhere to go."}
];

/** Compute Leo's Vein PSI (0.68 -> 0.88) smoothly across Part 3. */
function veinLevel(t) {
  if (t < 16) return 0.68;
  if (t < 31) return mix(0.68, 0.78, clamp((t - 21) / 10));
  if (t < 68) return mix(0.78, 0.80, clamp((t - 58) / 8));
  if (t < 90) return mix(0.80, 0.84, clamp((t - 78) / 7));
  if (t < 99.3) return t > 96.5 ? 0.94 : 0.84;
  return mix(0.84, 0.88, clamp((t - 103) / 18));
}

/** Floating heart-shaped confetti pieces for the studio mishap. */
function heartConfetti(k, start, count = 48) {
  const t = k.t - start;
  if (t < 0) return;
  const cols = ['#ff3d6e', '#ff85a2', '#ffd23f', '#ffffff'];
  for (let i = 0; i < count; i++) {
    const y = (t * (135 + rnd(i, 2) * 165) + rnd(i, 1) * 760) % 780 - 30;
    const x = rnd(i, 3) * 1280 + Math.sin(t * 2.6 + i) * 36;
    const s = 0.65 + rnd(i, 4) * 0.6;
    const col = cols[i % cols.length];
    k.layer({x, y, rot: i * 33 + t * 120 * (rnd(i, 5) - 0.5), scale: s}, () => {
      k.circle(-5, -3, 6, col);
      k.circle(5, -3, 6, col);
      k.poly([[-10.5, -1], [10.5, -1], [0, 11]], col);
    });
  }
}

/** Draw Kevin's word processor where the scrollbar is scrolled down 3 lines. */
function drawNovelScreen(k) {
  const scrollFix = ease.inOut(clamp((k.t - 50.2) / 3.4));
  const yOff = mix(-138, 12, scrollFix);

  // Word processor menu ribbon
  k.rect(116, 112, 1048, 52, '#e6eef7');
  k.line([[116, 164], [1164, 164]], '#b8c8dc', 2);
  const tabs = ['File', 'Edit', 'View', 'Panic', 'Help'];
  tabs.forEach((tb, i) => {
    k.rr(140 + i * 96, 123, 82, 30, 5, i === 1 ? '#ffd23f' : '#ffffff', {stroke: '#8fa5bf', width: 2});
    k.text(tb, 181 + i * 96, 144, {size: 15, font: 'Inter', weight: 800, fill: INK, quiet: true});
  });
  k.rr(760, 123, 270, 30, 6, '#1b2d45');
  k.text('GREAT_NOVEL_v4.DOC', 895, 144, {size: 14, font: 'Courier 10 Pitch', fill: '#ffd23f', quiet: true});

  // Document page
  k.rect(116, 164, 1048, 394, '#d3dfec');
  k.layer({clip: [168, 174, 900, 376, 4]}, () => {
    k.rect(168, 174, 900, 376, '#fffdf8', {stroke: '#9cb0c7', width: 2});
    k.layer({x: 205, y: 206 + yOff}, () => {
      // Paragraph 1 (sitting right above the fold until scrollFix!)
      k.rr(-14, -22, 845, 116, 8, scrollFix > 0.35 ? '#fff3b8' : '#f4f7fb', {stroke: scrollFix > 0.35 ? '#d98a16' : '#d5e0ec', width: 3});
      k.text('CHAPTER ONE: THE DISRUPTOR', 0, 4, {size: 21, font: 'Bitter', weight: 900, fill: '#b81d38', align: 'left', quiet: true});
      k.text('It was a dark and stormy Palo Alto morning. Brad sipped his', 0, 36, {size: 19, font: 'Lora', fill: INK, align: 'left', quiet: true});
      k.text('oat-milk cortado and whispered, "What if chairs had Wi-Fi?"', 0, 64, {size: 19, font: 'Lora', fill: INK, align: 'left', quiet: true});
      // Paragraph 2 (already visible)
      k.text('CHAPTER TWO: SERIES A', 0, 142, {size: 21, font: 'Bitter', weight: 900, fill: INK, align: 'left', quiet: true});
      k.text('The venture capitalists nodded slowly in Patagonia vests.', 0, 176, {size: 19, font: 'Lora', fill: INK, align: 'left', quiet: true});
      k.text('Nobody knew where Chapter One had gone. Until now.', 0, 206, {size: 19, font: 'Lora', fill: INK, align: 'left', quiet: true});
      // Blinking cursor
      if (Math.floor(k.t * 3) % 2 === 0) k.rect(455, 186, 3, 24, '#1b2229');
    });
  });

  // Giant obvious scrollbar on the right
  k.rect(1092, 174, 42, 376, '#b8c8dc', {stroke: INK, width: 2.5});
  const thumbY = mix(275, 184, scrollFix);
  const pulse = scrollFix < 0.8 ? 0.5 + 0.5 * Math.sin(k.t * 9) : 0;
  k.rr(1097, thumbY, 32, 92, 8, pulse > 0.5 ? '#ff5a5f' : '#3a6ea5', {stroke: INK, width: 2.5});

  // Big animated callout arrow pointing at the scrollbar
  if (scrollFix < 0.55) {
    const ax = 985 + Math.sin(k.t * 8) * 10;
    k.rr(768, thumbY + 12, 206, 48, 10, '#d91e36', {stroke: '#fff', width: 3});
    k.text('SCROLLBAR!', 871, thumbY + 44, {size: 22, font: 'Archivo Black', fill: '#fff', quiet: true});
    k.line([[ax, thumbY + 36], [1082, thumbY + 36]], '#d91e36', 9);
    k.poly([[1086, thumbY + 36], [1062, thumbY + 20], [1062, thumbY + 52]], '#d91e36');
  } else {
    k.rr(720, 468, 320, 56, 10, '#2a9d5c', {stroke: '#fff', width: 3});
    k.text('PARAGRAPH RESTORED!', 880, 504, {size: 22, font: 'Archivo Black', fill: '#fff', quiet: true});
  }

  // Ctrl + Z keyboard badge at bottom left
  if (k.t > 49.0) {
    const pop = ease.back(clamp((k.t - 49.0) / 0.35));
    k.layer({x: 345, y: 495, scale: pop}, () => {
      k.rr(-130, -32, 100, 58, 10, '#1e2c3d', {stroke: '#ffd23f', width: 3});
      k.text('CTRL', -80, 6, {size: 22, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
      k.text('+', -10, 6, {size: 28, font: 'Archivo Black', fill: INK, quiet: true});
      k.rr(16, -32, 74, 58, 10, '#1e2c3d', {stroke: '#ffd23f', width: 3});
      k.text('Z', 53, 6, {size: 24, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
    });
  }
}

/** Draw Barb's printed YouTube video on inkjet paper with a finger poking the Play triangle. */
function drawPrintedYoutube(k) {
  // Wooden kitchen table surface
  k.rect(116, 112, 1048, 446, '#6e4e37');
  for (let i = 0; i < 6; i++) k.line([[116, 150 + i * 76], [1164, 150 + i * 76]], '#593d29', 3);

  // Crisp printed sheet of inkjet paper
  k.layer({x: 610, y: 336, rot: -2.5}, () => {
    k.rr(-320, -192, 640, 384, 4, '#faf6ec', {stroke: INK, width: 4});
    // Subtle inkjet paper grain / header
    k.text('www.youtube.com/watch?v=cat-piano   —   Printed 1 of 1', 0, -162, {size: 13, font: 'Courier 10 Pitch', fill: '#6b7582', quiet: true});
    // Printed video thumbnail rectangle
    k.rr(-268, -144, 536, 266, 8, '#1c2a3a', {stroke: INK, width: 3});
    // Printed cute cat-on-piano vector doodle inside thumbnail
    k.ellipse(-90, 26, 76, 52, '#f2a65a', {stroke: INK, width: 3});
    k.circle(-90, -34, 42, '#f2a65a', {stroke: INK, width: 3});
    k.poly([[-122, -60], [-108, -94], [-86, -68]], '#f2a65a', {stroke: INK, width: 3});
    k.poly([[-58, -60], [-72, -94], [-94, -68]], '#f2a65a', {stroke: INK, width: 3});
    k.circle(-104, -38, 5, INK);
    k.circle(-76, -38, 5, INK);
    // Mini piano keys
    k.rect(18, 22, 185, 68, '#ffffff', {stroke: INK, width: 3});
    for (let i = 0; i < 6; i++) k.line([[48 + i * 28, 22], [48 + i * 28, 90]], INK, 2);
    for (let i = 0; i < 5; i++) if (i !== 2) k.rect(38 + i * 28, 22, 18, 42, INK);

    // Big red YouTube play button in the center of the printed paper
    k.rr(-62, -46, 124, 84, 18, '#d91e36', {stroke: '#ffffff', width: 4});
    k.poly([[-18, -22], [-18, 20], [28, -1]], '#ffffff');

    // Static printed progress bar stuck at 0:00 / 4:12
    k.rect(-246, 102, 492, 8, '#5a6a7d');
    k.circle(-246, 106, 9, '#d91e36');
    k.text('0:00 / 4:12  (INKJET)', -246, 162, {size: 16, font: 'Inter', weight: 800, fill: INK, align: 'left', quiet: true});
    k.text('PAGE 1 OF 1 · LOW MAGENTA', 246, 162, {size: 13, font: 'Inter', weight: 700, fill: '#b81d38', align: 'right', quiet: true});
  });

  // Animated finger repeatedly poking the paper Play triangle
  const cycle = (k.t * 2.6) % 1;
  const poke = Math.sin(cycle * Math.PI);
  const fx = 650 + (1 - poke) * 95;
  const fy = 365 + (1 - poke) * 80;

  // Tap shockwave rings on the paper when finger hits
  if (poke > 0.72) {
    const r = (poke - 0.72) / 0.28;
    k.circle(610, 330, 24 + r * 62, null, {stroke: '#ff3d6e', width: 4, alpha: 1 - r});
    k.text('TAP!', 525, 278 - r * 18, {size: 26, font: 'Archivo Black', fill: '#ff3d6e', stroke: '#ffffff', width: 5, quiet: true});
  }

  // Cartoon pointing hand/finger
  k.layer({x: fx, y: fy, rot: -32}, () => {
    k.rr(-14, -18, 175, 42, 20, '#f6c39c', O);
    k.rr(125, -48, 95, 106, 26, '#f6c39c', O);
    k.rr(-10, -11, 24, 28, 10, '#ffe4cf', {stroke: INK, width: 2});
  });
}

export default defineFilm({
  id: 'happy-anniversary-p3',
  title: 'THE TECH GUY: HAPPY ANNIVERSARY — Part 3',
  tagline: 'You cannot double-click a piece of paper. Please stop trying.',
  seconds: 150,
  cast: {
    leo: A.CAST.leo,
    bex: A.CAST.bex,
    kevin: A.CAST.kevin,
    barb: A.CAST.barb
  },
  lines,

  draw(k) {
    const t = k.t;
    const vein = veinLevel(t);
    const anger = clamp((vein - 0.55) / 0.45);
    const mugState = t >= 82.4 ? 'broken' : 'cracked';

    // =========================================================================
    // 0-16s — SEGMENT 3 OPEN: ROSES DELIVERY
    // =========================================================================
    if (t < 16) {
      if (t < 9.6) {
        // Wide studio shot with roses, cracked mug, floating balloons, Bex cheering
        const zoom = mix(1.0, 1.05, k.p(0, 9.6, 'inOut'));
        k.cam({x: 640, y: 360, zoom}, () => {
          A.leoAtDesk(k, {
            roses: true, mug: 'cracked', vein,
            emotion: t < 5.5 ? 'warm' : 'nervous',
            motion: t < 5.5 ? 'lean-mic' : 'deadpan',
            from: t < 5.5 ? 0 : 5.5,
            bexEmotion: 'excited', bexMotion: 'big-wave', bexFrom: 5.5,
            bexSign: 'ROSES FOR LEO & BRENDA!'
          });
          // Reusable party balloon bunches bobbing in the studio
          const bob = Math.sin(t * 2.1) * 8;
          place(k, 'prop.balloon-bunch', 135, 520 + bob, {scale: 0.72});
          place(k, 'prop.balloon-bunch', 1155, 515 - bob, {scale: 0.72});
        });
        k.nameCard('SEGMENT 3: ROSES & REGRETS', 'The Tech Guy Live · 5:00 - 7:30', 0.4, 4.4, {x: 48, y: 545, color: '#ffd23f'});
      } else if (t < 13.6) {
        // Close-up of Leo's polite smile & twitching vein + devastating text from Brenda
        A.leoCloseUp(k, {
          vein, emotion: 'warm', motion: 'deadpan', from: 9.6,
          redTint: 0.18, zoom: mix(1.0, 1.08, k.p(9.6, 13.6, 'linear')),
          shake: t > 11.2 ? 1.8 : 0.6, x: 460
        });
        A.phoneText(k, 'BRENDA (EX)', [
          'Keep the station roses.',
          'I kept the house & SUV.'
        ], {x: 790, y: 205, w: 375});
      } else {
        // Back to studio desk as line one rings
        A.leoAtDesk(k, {
          roses: true, mug: 'cracked', vein, phoneRing: t > 15.2,
          emotion: 'warm', motion: 'lean-mic', from: 13.6,
          bexEmotion: 'excited', bexMotion: 'celebrate', bexFrom: 13.6,
          bexSign: 'ROSES FOR LEO & BRENDA!'
        });
        place(k, 'prop.balloon-bunch', 135, 520 + Math.sin(t * 2.1) * 8, {scale: 0.72});
      }
      A.pressureHud(k, vein, {x: 1205, y: 128});
      A.broadcastStock(k, {anger, partLabel: 'PART 3 · 5:00-7:30', ticker: TICKER});
      k.fade(0, 0.45);
      return;
    }

    // =========================================================================
    // 16-68s — CALLER #5: KEVIN FROM PALO ALTO
    // =========================================================================
    if (t < 68) {
      if (t < 21.5) {
        // Phone rings, Leo picks up line 1 with callerBox popping in
        A.leoAtDesk(k, {
          roses: true, mug: 'cracked', vein, phoneRing: t < 17.5,
          emotion: 'warm', motion: 'lean-mic', from: 17.5,
          bexEmotion: 'excited', bexMotion: 'big-wave', bexFrom: 16,
          bexSign: 'LINE 1: PALO ALTO!'
        });
        if (t > 17.0) {
          A.callerBox(k, 'kevin', 'Kevin', 'Palo Alto', {
            emotion: 'excited', motion: 'big-wave', from: 17.0,
            setId: 'set.open-plan-office', propId: 'prop.cartoon-laptop',
            x: 915, y: 210
          });
        }
      } else if (t < 25.9) {
        // Dramatic split-screen as Kevin gushes Happy 15th!
        A.splitCall(k, {
          leoEmotion: 'warm', leoMotion: 'deadpan', leoFrom: 21.5, vein,
          callerId: 'kevin', callerName: 'KEVIN', callerCity: 'PALO ALTO',
          callerEmotion: 'excited', callerMotion: 'celebrate', callerFrom: 21.6,
          callerSet: 'set.open-plan-office',
          callerExtra: kk => place(kk, 'prop.cartoon-laptop', 1125, 690, {scale: 0.75})
        });
      } else if (t < 35.6) {
        // SHOWSTOPPER: k.stage3d + k.vertigo dolly-zoom on Leo's frozen polite smile!
        const u = ease.inOut(clamp((t - 25.9) / 7.5));
        k.stage3d({
          ...k.vertigo(u, {subject: 1000, from: 1000, to: 460}),
          shake: t > 29 ? 2.5 : 0.8
        }, [
          {
            z: 1800,
            draw: () => {
              // Oversize background (scale 3.4) so dolly-zoom never reveals frame edges
              k.layer({x: 640, y: 360, scale: 3.4}, () => {
                k.layer({x: -640, y: -360}, () => {
                  place(k, 'set.podcast-studio', 640, 720, {air: true});
                  place(k, 'prop.balloon-bunch', 250, 620, {scale: 0.9});
                  place(k, 'prop.balloon-bunch', 1030, 620, {scale: 0.9});
                });
              });
            }
          },
          {
            z: 1000,
            draw: () => {
              k.actor('leo', 560, 1085, 2.25, {emotion: 'warm', motion: 'deadpan', from: 26, gaze: 'camera', shadow: false, feet: false});
              A.foreheadVein(k, 560 + 22 * 2.25, 1085 - 362 * 2.25, vein, {scale: 2.05});
            }
          }
        ]);
        // Thought bubble showing the divorce decree while Kevin praises Leo's marriage & home!
        if (t > 27.0 && t < 35.0) {
          asset('shot.thought-bubble').run(k, {
            start: 27.0, end: 35.0, x: 935, y: 245, from: [650, 320], text: '',
            inner: kk => {
              kk.rect(-230, -150, 460, 300, '#f3e7d0');
              A.divorceDoc(kk, 0, 10, {scale: 0.56, rot: -4, stamp: 'BRENDA GETS ALL'});
            }
          });
        }
      } else if (t < 44.5) {
        // Kevin panics about his vanished first paragraph
        A.splitCall(k, {
          leoEmotion: 'deadpan', leoMotion: 'lean-mic', leoFrom: 35.6, vein,
          callerId: 'kevin', callerName: 'KEVIN', callerCity: 'PALO ALTO',
          callerEmotion: 'nervous', callerMotion: 'hands-up', callerFrom: 35.7,
          callerSet: 'set.open-plan-office',
          callerExtra: kk => place(kk, 'prop.cartoon-laptop', 1125, 690, {scale: 0.75})
        });
      } else if (t < 54.0) {
        // Tech insert: Kevin's word processor with the scrollbar scrolled down 3 lines
        A.techInsert(k, {
          title: "KEVIN'S SCREEN — NOVEL EMERGENCY",
          subtitle: 'LINE 1 · PALO ALTO',
          bg: '#e6eef7',
          drawContent: drawNovelScreen
        });
        // Small Leo PiP in bottom-left corner calmly guiding him
        k.layer({x: 34, y: 412}, () => {
          k.rr(-4, -4, 178, 138, 10, '#101824', {stroke: '#d91e36', width: 4});
          k.layer({clip: [0, 0, 170, 130, 6]}, () => {
            k.rect(0, 0, 170, 130, '#223347');
            k.actor('leo', 85, 345, 0.85, {emotion: 'warm', motion: 'speaking', from: 44.6, gaze: 'right', shadow: false, feet: false});
            A.foreheadVein(k, 85 + 18, 345 - 305, vein, {scale: 0.7});
          });
        });
      } else if (t < 62.8) {
        // Kevin gasps "You're a wizard! Give Brenda a hug!"
        A.splitCall(k, {
          leoEmotion: 'warm', leoMotion: 'deadpan', leoFrom: 54.0, vein,
          callerId: 'kevin', callerName: 'KEVIN', callerCity: 'PALO ALTO',
          callerEmotion: 'triumphant', callerMotion: 'celebrate', callerFrom: 54.0,
          callerSet: 'set.open-plan-office',
          callerExtra: kk => place(kk, 'prop.cartoon-laptop', 1125, 690, {scale: 0.75})
        });
      } else {
        // Tight close-up on Leo delivering the attorney punchline
        A.leoCloseUp(k, {
          vein, emotion: 'warm', motion: 'deadpan', from: 63.0,
          redTint: 0.3, zoom: mix(1.0, 1.12, k.p(62.8, 68, 'out')), shake: 2.2
        });
      }
      const hudPos = (t >= 21.5 && t < 25.9) || (t >= 35.6 && t < 44.5) || (t >= 54.0 && t < 62.8)
        ? {x: 1205, y: 170}
        : {x: 1205, y: 128};
      A.pressureHud(k, vein, hudPos);
      A.broadcastStock(k, {anger, partLabel: 'PART 3 · CALLER #5', ticker: TICKER});
      return;
    }

    // =========================================================================
    // 68-90s — STUDIO CONFETTI MISHAP & MUG BREAKS
    // =========================================================================
    if (t < 90) {
      if (t < 78.0) {
        // Confetti cannon erupts in studio with handheld camera energy!
        asset('shot.handheld').run(k, {
          amp: t > 69.2 ? 1.4 : 0.6, zoom: 1.05,
          scene: kk => {
            A.leoAtDesk(kk, {
              roses: true, mug: 'cracked', vein,
              emotion: t < 73.6 ? 'nervous' : 'deadpan',
              motion: t < 73.6 ? 'hands-up' : 'lean-mic',
              from: t < 73.6 ? 69.5 : 73.6,
              bexEmotion: 'excited', bexMotion: 'celebrate', bexFrom: 69.5,
              bexSign: 'CONFETTI TIME!!'
            });
            place(kk, 'prop.balloon-bunch', 135, 515 + Math.sin(t * 2.5) * 10, {scale: 0.75});
            place(kk, 'prop.balloon-bunch', 1155, 510 - Math.sin(t * 2.5) * 10, {scale: 0.75});
            // Piled confetti hearts on the laptop keyboard
            if (t > 71.0) {
              const pile = clamp((t - 71.0) / 3.0);
              for (let i = 0; i < Math.floor(18 * pile); i++) {
                const cx = 770 + rnd(i, 12) * 180;
                const cy = 515 + rnd(i, 13) * 28;
                kk.circle(cx, cy, 6, i % 2 ? '#ff3d6e' : '#ffd23f');
              }
            }
          }
        });
        if (t >= 69.2) {
          asset('shot.confetti-rain').run(k, {start: 69.2, count: 140, colors: ['#ff3d6e', '#ff85a2', '#ffd23f', '#ffffff', '#ff5a5f']});
          heartConfetti(k, 69.4, 44);
        }
      } else if (t < 86.7) {
        // Leo grips the cracked #1 HUBBY mug -> SNAPS cleanly in half at 82.4s!
        const broke = t >= 82.4;
        const jolt = broke && t < 83.2 ? 14 * (1 - (t - 82.4) / 0.8) : (t > 80.5 && !broke ? 3.5 : 1.0);
        k.cam({x: 640, y: 380, zoom: broke ? 1.16 : mix(1.04, 1.14, k.p(78, 82.4, 'in')), shake: jolt}, () => {
          A.leoAtDesk(k, {
            roses: true, mug: mugState, vein,
            emotion: broke ? 'deadpan' : 'warm',
            motion: broke ? 'deadpan' : 'lean-mic',
            from: broke ? 82.4 : 78.2,
            bexEmotion: 'excited', bexMotion: 'celebrate', bexFrom: 78.0,
            bexSign: broke ? 'GREAT ENERGY LEO!' : 'SIP THAT LOVE!'
          });
          // Coffee puddle spreading onto the divorce papers when mug breaks!
          if (broke) {
            const spread = ease.out(clamp((t - 82.4) / 1.4));
            k.ellipse(450, 535, 22 + spread * 95, 7 + spread * 16, '#4a2810', {alpha: 0.82});
            k.ellipse(395, 530, 12 + spread * 48, 4 + spread * 11, '#3b1e0a', {alpha: 0.72});
          }
        });
        if (broke) {
          asset('shot.spark-shower').run(k, {start: 82.4, x: 505, y: 505, rate: 2.2, dur: 1.4, color: '#fff4dc', power: 480});
        }
        heartConfetti(k, 69.4, 24);
      } else {
        // Control booth cutaway: Bex beaming with clipboard & HUGE thumbs-up energy!
        A.leoAtDesk(k, {
          roses: true, mug: 'broken', vein, phoneRing: t > 89.0,
          emotion: 'deadpan', motion: 'deadpan', from: 86.7,
          bexEmotion: 'triumphant', bexMotion: 'celebrate', bexFrom: 86.7,
          bexSign: 'GREAT ENERGY LEO!'
        });
        place(k, 'prop.clipboard', 385, 325, {scale: 0.85});
        heartConfetti(k, 69.4, 18);
      }
      A.pressureHud(k, vein, {x: 1205, y: 128});
      A.broadcastStock(k, {anger, partLabel: 'PART 3 · LIVE STUDIO', ticker: TICKER});
      return;
    }

    // =========================================================================
    // 90-150s — CALLER #6: BARB FROM CHICO
    // =========================================================================
    if (t < 96.5) {
      // Phone rings, Leo answers Line 2, hears "Hi Leo, it's B—"
      A.leoAtDesk(k, {
        roses: true, mug: 'broken', vein, phoneRing: t < 91.2,
        emotion: 'warm', motion: 'lean-mic', from: 91.2,
        bexEmotion: 'excited', bexMotion: 'big-wave', bexFrom: 90,
        bexSign: 'LINE 2: CALLER B!'
      });
      if (t > 94.5) {
        // Mystery caller silhouette box right before the reveal
        k.layer({x: 915, y: 210}, () => {
          k.rr(-4, -4, 318, 240, 12, '#0f1722', {stroke: '#ff3d6e', width: 4});
          k.rect(0, 0, 310, 232, '#1a1018');
          k.text('LINE 2: "B..."', 155, 128, {size: 28, font: 'Archivo Black', fill: '#ff5a7a', quiet: true});
        });
      }
      A.pressureHud(k, vein, {x: 1205, y: 128});
      A.broadcastStock(k, {anger, partLabel: 'PART 3 · LINE 2', ticker: TICKER});
      return;
    }

    if (t < 99.3) {
      // HARD RECORD SCRATCH + HORROR GRADE FLASH: Leo freezes in absolute dread thinking it's BRENDA!
      const u = clamp((t - 96.5) / 2.8);
      k.cam({x: 640, y: 360, zoom: mix(1.06, 1.24, ease.out(u)), shake: 6 * (1 - u * 0.5), rot: -3 * u}, () => {
        place(k, 'set.confession-spotlight', 640, 720);
        k.actor('leo', 640, 1110, 2.35, {emotion: 'nervous', motion: 'surprised', from: 96.5, gaze: 'camera', shadow: false, feet: false});
        A.foreheadVein(k, 640 + 22 * 2.35, 1110 - 362 * 2.35, 0.96, {scale: 2.35});
      });
      // Dramatic BRENDA? flash card
      k.rr(455, 68, 370, 68, 10, '#140408e0', {stroke: '#ff2442', width: 5});
      k.text('...BRENDA?!', 640, 116, {size: 42, font: 'Archivo Black', fill: '#ff3d5a', quiet: true});
      k.grade('horror', 0.7);
      A.pressureHud(k, 0.94, {x: 1205, y: 128});
      A.broadcastStock(k, {anger: 1, partLabel: 'PART 3 · DEFCON 1', ticker: TICKER});
      return;
    }

    if (t < 108.2) {
      // Relief -> instant exasperation: "—Barb from Chico! Happy 15th to you and Brenda!"
      A.splitCall(k, {
        leoEmotion: t < 104.2 ? 'exhausted' : 'warm',
        leoMotion: t < 104.2 ? 'deadpan' : 'lean-mic',
        leoFrom: t < 104.2 ? 99.4 : 104.2,
        vein,
        callerId: 'barb', callerName: 'BARB', callerCity: 'CHICO',
        callerEmotion: 'excited', callerMotion: 'big-wave', callerFrom: 99.4,
        callerSet: 'set.homecoming-cottage'
      });
      A.pressureHud(k, vein, {x: 1205, y: 170});
      A.broadcastStock(k, {anger, partLabel: 'PART 3 · CALLER #6', ticker: TICKER});
      return;
    }

    if (t < 118.4) {
      // Barb explains printing out a YouTube video and poking the paper
      if (t < 112.8) {
        A.splitCall(k, {
          leoEmotion: 'suspicious', leoMotion: 'deadpan', leoFrom: 108.4, vein,
          callerId: 'barb', callerName: 'BARB', callerCity: 'CHICO',
          callerEmotion: 'concerned', callerMotion: 'present', callerFrom: 108.4,
          callerSet: 'set.homecoming-cottage'
        });
      } else {
        // Tech insert: crisp printed YouTube video being poked repeatedly by a finger!
        A.techInsert(k, {
          title: 'BARB’S KITCHEN TABLE — INKJET STREAMING',
          subtitle: 'LINE 2 · CHICO',
          bg: '#6e4e37',
          drawContent: drawPrintedYoutube
        });
      }
      A.pressureHud(k, vein, t < 112.8 ? {x: 1205, y: 170} : {x: 1218, y: 128});
      A.broadcastStock(k, {anger, partLabel: 'PART 3 · CALLER #6', ticker: TICKER});
      return;
    }

    if (t < 123.2) {
      // INSIDE LEO'S HEAD: Tilting floor + speed-lines + popup-storm erupting behind Leo's steaming close-up!
      const zoom = mix(1.0, 1.1, k.p(118.4, 123.2, 'out'));
      k.cam({x: 640, y: 360, zoom, shake: 3.8}, () => {
        place(k, 'set.tilting-office-floor', 640, 720);
        k.rect(0, 0, 1280, 720, '#d91636', {alpha: 0.28});
        asset('shot.speed-lines').run(k, {start: 118.4, end: 123.2, x: 640, y: 360, mode: 'radial', color: '#ffd23f', count: 72});
        asset('shot.popup-storm').run(k, {
          start: 118.4,
          count: 10,
          title: 'BRAIN.EXE',
          button: 'SMILE',
          seed: 3,
          messages: ['PAPER ERROR', 'INKJET != WIFI', 'STAY POLITE', 'DO NOT SCREAM']
        });
        k.actor('leo', 640, 1110, 2.35, {emotion: 'warm', motion: 'deadpan', from: 118.4, gaze: 'camera', shadow: false, feet: false});
        A.foreheadVein(k, 640 + 22 * 2.35, 1110 - 362 * 2.35, 0.88, {scale: 0.92 * 2.35});
        asset('shot.smoke-plume').run(k, {start: Math.max(0, t - 4), x: 495, y: 1110 - 320 * 2.35, color: '#ffffff'});
        asset('shot.smoke-plume').run(k, {start: Math.max(0, t - 4), x: 785, y: 1110 - 320 * 2.35, color: '#ffffff'});
      });
      A.pressureHud(k, 0.88, {x: 1205, y: 128});
      A.broadcastStock(k, {anger: 0.92, partLabel: 'PART 3 · VEIN 88%', ticker: TICKER});
      return;
    }

    if (t < 133.4) {
      // Yet Leo smoothly and warmly explains: "Paper is a wonderful medium, Barb..."
      A.leoCloseUp(k, {
        vein: 0.88, emotion: 'warm', motion: 'speaking', from: 123.2,
        steam: true, redTint: 0.6, zoom: mix(1.06, 1.0, k.p(123.2, 133.4, 'inOut')), shake: 1.4
      });
      A.pressureHud(k, 0.88, {x: 1205, y: 128});
      A.broadcastStock(k, {anger: 0.85, partLabel: 'PART 3 · CALLER #6', ticker: TICKER});
      return;
    }

    if (t < 143.0) {
      // Barb asks about double-clicking with a ballpoint; Leo calmly steers her to her browser
      A.splitCall(k, {
        leoEmotion: 'warm', leoMotion: t < 138.2 ? 'deadpan' : 'lean-mic', leoFrom: t < 138.2 ? 133.6 : 138.2,
        vein: 0.88,
        callerId: 'barb', callerName: 'BARB', callerCity: 'CHICO',
        callerEmotion: 'excited', callerMotion: 'point', callerFrom: 133.6,
        callerSet: 'set.homecoming-cottage',
        callerExtra: kk => place(kk, 'prop.terms-parchment', 1125, 450, {scale: 0.34, title: 'YOUTUBE'})
      });
      A.pressureHud(k, 0.88, {x: 1205, y: 170});
      A.broadcastStock(k, {anger: 0.85, partLabel: 'PART 3 · CALLER #6', ticker: TICKER});
      return;
    }

    // 143-150s — Heading into the final segment (Part 4) with Vein PSI at 88%!
    k.cam({x: 640, y: 360, zoom: mix(1.0, 1.08, k.p(143, 149.5, 'inOut'))}, () => {
      A.leoAtDesk(k, {
        roses: true, mug: 'broken', vein: 0.88,
        emotion: 'warm', motion: 'lean-mic', from: 143.2,
        bexEmotion: 'excited', bexMotion: 'big-wave', bexFrom: 143.2,
        bexSign: '1 SEGMENT LEFT!'
      });
      place(k, 'prop.balloon-bunch', 135, 520 + Math.sin(t * 2) * 8, {scale: 0.72});
    });
    A.pressureHud(k, 0.88, {x: 1205, y: 128});
    A.broadcastStock(k, {anger: 0.88, partLabel: 'NEXT: PART 4 · FINALE', ticker: TICKER});
    k.fade(149.1, 150.0, {out: true});
  },

  sound(s) {
    // Continuous layered music beds from 0 to 150s (no silence gaps > -45 dB)
    s.music(asset('music.jingle-slick-tech').tune,  {from: 0,    to: 18.2, gain: 0.32});
    s.music(asset('music.gameshow-thinking').tune,  {from: 17.8, to: 44.8, gain: 0.28});
    s.music(asset('music.panic-strings').tune,      {from: 44.4, to: 68.4, gain: 0.30});
    s.music(asset('music.action-ostinato').tune,    {from: 68.0, to: 91.4, gain: 0.30});
    s.music(asset('music.horror-creep').tune,       {from: 91.0, to: 104.4, gain: 0.34});
    s.music(asset('music.panic-strings').tune,      {from: 104.0, to: 134.0, gain: 0.30});
    s.music(asset('music.action-ostinato').tune,    {from: 133.6, to: 148.2, gain: 0.28});
    s.music(asset('music.sting-fall').tune,         {from: 147.6, to: 150.0, gain: 0.36});

    // Sound effects on every key comedic beat
    asset('sound.phone-interrupt').cue(s, 16.0);       // Kevin calls on Line 1
    asset('sound.typing-session').cue(s, 51.0, {length: 2.2}); // Kevin scrolls & Ctrl+Z
    asset('sound.office-fax-incident').cue(s, 69.2);   // Confetti cannon mishap
    asset('sound.typing-session').cue(s, 74.2, {length: 1.8}); // Confetti inside keyboard
    asset('sound.sitcom-fail').cue(s, 82.4);           // #1 HUBBY mug splits in half
    asset('sound.phone-interrupt').cue(s, 89.8);       // Barb calls on Line 2
    asset('sound.record-scratch-stop').cue(s, 96.5);   // "Hi Leo, it's B—" dread freeze!
    asset('sound.office-fax-incident').cue(s, 113.5);  // Inkjet YouTube paper tap gag
    asset('sound.alarm-red-alert').cue(s, 118.5, {length: 3.5}); // Popup-storm & Vein 88%!
  }
});
