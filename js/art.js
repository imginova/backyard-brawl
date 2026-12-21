/* =====================================================================
   art.js: the ASCII drawings of every plant and zombie, in color.

   Each drawing has three parts:
     art   the drawing itself (a list of lines)
     ink   a color map of the same shape: one letter per character
           saying which palette color paints it. A space (or a missing
           letter) means the main color `a`.
     pal   the palette: { a: '#hex', b: '#hex', ... }
   For example Sunflower's ink paints its petals yellow (a), the edge of
   its face brown (f), its eyes and smile light (k) and its stem green (g).

   Plants face RIGHT (toward the zombies) and zombies face LEFT, arms out.
   The colors follow the real characters' look; eyes use a light color
   on purpose, because black would vanish on the dark background.

   The drawings are written with art`...` (String.raw), so a backslash
   (\) stays a backslash. A drawing must never END with a backslash (it
   would swallow the closing backtick), so they end with a space. Keep
   the art ASCII-only: other symbols come from different fonts with
   different widths and break the lines up.
   ===================================================================== */

// art`...` turns a drawing into a list of its lines, dropping the empty
// first line that comes from starting the drawing on a new line.
const art = strings => String.raw(strings).split('\n').slice(1);

// Colors many characters share.
const EYE = '#f2efe4';     // light eyes
const STEM = '#3f9b30';    // plant stems and leaves
const ZOMBIE_PAL = {       // a zombie: skin, eyes, hair, coat, white shirt, red tie, pants
  a: '#9db38a', k: EYE, h: '#9a7a52', c: '#7a5434', w: '#e9e4d6', r: '#d0403a', p: '#5e4a34',
};

const DRAWINGS = {
  // ================= PLANTS =================
  peashooter: {
    pal: { a: '#a8e04c', b: '#357f27', g: STEM, k: EYE },
    art: art`
    ___
 ~ /   \___
  (  o  ___)O
   \___/
     |
  \__|__/ `,
    ink: art`

 b
     k

     g
  ggggggg`,
  },
  sunflower: {
    pal: { a: '#ffd21f', f: '#c97a2c', g: STEM, k: EYE },
    art: art`
  \  |  /
 '.\ | /.'
--=(^u^)=--
 .'/ | \'.
     |/
   \_|_/ `,
    ink: art`


   fkkkf

     gg
   ggggg`,
  },
  solarblaze: {
    pal: { a: '#ff6a2a', y: '#ffd21f', f: '#8a2a10', g: STEM, k: EYE },
    art: art`
 ( \ ) / (
 ')\ | /('
~~=(>_<)=~~
 ,(/ | \),
     |/
   \_|_/ `,
    ink: art`
 y   y   y
 y      y
   fkkkf
 y      y
     gg
   ggggg`,
  },
  walnut: {
    pal: { a: '#c8883a', d: '#8b5a2b', k: EYE },
    art: art`
  .----.
 / ,    \
| (o)(o) |
|   --   |
|        |
 \______/ `,
    ink: art`

   d
  kkkkkk
    dd
`,
  },
  potatomine: {
    pal: { a: '#c08a44', s: '#b0b0b0', r: '#ff2a2a', d: '#6b4a2b', k: EYE },
    art: art`
      @
      |
   .--'--.
  ( o   o )
~~~~~~~~~~~~~ `,
    ink: art`
      r
      s

    k   k
ddddddddddddd`,
  },
  chomper: {
    pal: { a: '#9a4cc0', w: '#ffffff', r: '#e0506a', g: STEM, k: EYE },
    art: art`
   _____
  / o   \vVvV
 |       >
  \_____/^^^^
     ||
   \_||_/ `,
    ink: art`

    k    wwww
         r
         wwww
     gg
   gggggg`,
  },
  squash: {
    pal: { a: '#c9d68a', d: '#6f7f34', g: STEM, k: EYE },
    art: art`
    _\_
  .'    '.
 /  \  /  \
|  (o)(o)  |
|   /--\   |
 '-.____.-' `,
    ink: art`
    ggg

    d  d
   kkkkkk
    dddd
`,
  },
  lightningreed: {
    pal: { a: '#8ff4ff', w: '#ffffff', g: STEM, k: '#1e6e9a' },
    art: art`
   .\/.  *
  ( o  )-z
   \  /
    ||
    ||/
  \_||_/ `,
    ink: art`
         w
    k   ww

    gg
    ggg
  gggggg`,
  },
  bonkchoy: {
    pal: { a: '#edefe0', g: '#4e9a2f', k: '#3f7a2a' },
    art: art`
   \\|//
   (\|/)
 @=(>_<)=@
    |  |
    |__| `,
    ink: art`
   ggggg
   ggggg
 gg kkk gg
`,
  },
  garlic: {
    pal: { a: '#f3ebd9', p: '#b48acd', g: '#7cb342', k: '#6a4a8a' },
    art: art`
    ,|,
   /   \
  / | | \
 (  -_-  )
  \_|_|_/ `,
    ink: art`
    ggg

    p p
    kkk
    p p`,
  },

  // ================= WORLD 2 PLANTS =================
  puffshroom: {
    pal: { a: '#c79be8', s: '#e9dcc0', k: EYE },
    art: art`
  .-.   .-.
 (o.o) (o.o)
  ) (   ) ( `,
    ink: art`

  k k   k k
  sss   sss`,
  },
  // Sun shroom has a drawing for each growth stage.
  sunshroomS: {
    pal: { a: '#f2b632', s: '#e9dcc0', k: EYE },
    art: art`

  .-.
 (^u^)
  |_| `,
    ink: art`


  kkk
  sss`,
  },
  sunshroom: {
    pal: { a: '#f2b632', s: '#e9dcc0', k: EYE },
    art: art`
   .---.
  ( ^u^ )
   '---'
    | | `,
    ink: art`

    kkk

    sss`,
  },
  sunshroomL: {
    pal: { a: '#ffc93a', s: '#e9dcc0', k: EYE },
    art: art`
  .-----.
 (  ^u^  )
  '-----'
    | |
    |_| `,
    ink: art`

    kkk

    sss
    sss`,
  },
  fumeshroom: {
    pal: { a: '#9b6fc3', s: '#d9c8a8', k: EYE, f: '#b7e04a' },
    art: art`
   .---.
  ( >_< )~~~
   '---'
   |   | `,
    ink: art`

    kkk  fff

   sssss`,
  },
  // Block buster follows the official Blockbuster (PvZ Heroes): a spiky
  // green bush with yellow stripes and curling teal vines, angry eyes and
  // gritted teeth, sitting on a broken purple gravestone.
  blockbuster: {
    pal: { a: '#3fa13a', y: '#ffe94a', t: '#2f9a9a', k: EYE, w: '#f4f1e8', p: '#8a7aa8' },
    art: art`
 @, /^\ ,@
 /^^^^^^^\
< \o   o/ >
<  [WWW]  >
 \/\/\/\/\
  _[#][#]_ `,
    ink: art`
 tt  y  tt
   y   y
   k   k
y  wwwww  y
   y   y
  ppppppppp`,
  },
  // Peconalith follows the official Pecanolith (PvZ Heroes): a dark stone
  // shaped like a Tall-nut crossed with a tombstone, with two big round
  // hollow eyes and grooves down its lower half, standing in a mound of
  // dirt with a bone in it.
  peconalith: {
    pal: { a: '#a7a2b8', m: '#6c6780', b: '#8a5a2e', w: '#f4f1e8' },
    art: art`
  .----.
 /      \
 | ()() |
 |      |
 | |  | |
~~~~o=o~~~ `,
    ink: art`




   m  m
bbbbwwwbbb`,
  },
  torchwood: {
    pal: { a: '#8a5a32', f: '#ff8a2a', y: '#ffd21f', k: EYE },
    art: art`
  )\(/(
 ( ^^^ )
 |o   o|
 | \_/ |
 |_____| `,
    ink: art`
  fyfyf
 f yyy f
  k   k
   kkk`,
  },

  // ================= WORLD 3 (not in the game yet) =================
  // Dual Pistol Acorn: a cowboy acorn with a pistol in each hand.
  // Follows the official Dual Pistol Pinecone (PvZ 2, Chinese version):
  // a cap of pinecone scales with a little stem, a sure-of-itself look and
  // two scaly pinecone fists for pistols.
  acorn: {
    pal: { a: '#d8913a', c: '#a0602a', s: '#6e4a26', f: '#b8712e', k: EYE },
    art: art`
     ,
   /vvvv\
  (vvvvvv)
{(|\o  o/|)}
  \   ~  /
   '----' `,
    ink: art`
     s
   cccccc
  cccccccc
ff  k  k  ff`,
  },
  // Ice pea and Fire pea (world 3, not in the game yet): Peashooters with a
  // snowflake or a flame.
  icepea: {
    pal: { a: '#9fd8ff', w: '#f4fbff', g: STEM, k: EYE },
    art: art`
    ___
 * /   \___
  (  o  ___)*
   \___/
     |
  \__|__/ `,
    ink: art`

 w
     k      w

     g
  ggggggg`,
  },
  firepea: {
    pal: { a: '#ff8a2a', f: '#ff4a1a', y: '#ffd21f', b: '#357f27', g: STEM, k: EYE },
    art: art`
    ^^^
 ~ /   \___
  (  o  ___)@
   \___/
     |
  \__|__/ `,
    ink: art`
    yfy
 b
     k      f

     g
  ggggggg`,
  },
  // World 3 "pool" plants (not in the game yet).
  // Tangle kelp: a knot of kelp with eyes, poking out of the water.
  tanglekelp: {
    pal: { a: '#6fa84a', d: '#3f6a2a', k: EYE, w: '#4a90c8' },
    art: art`
  ~\|/~
 ~(o_o)~
  )\ /(
 (( Y ))
~~~~~~~~~ `,
    ink: art`
  d   d
 d k k d


wwwwwwwww`,
  },
  // Endurian: a grumpy spiky durian.
  endurian: {
    pal: { a: '#c8c84a', s: '#7f8a24', k: EYE },
    art: art`
  /\/\/\
 < o  o >
<   ^^   >
 <\____/>
  \/\/\/ `,
    ink: art`
  ssssss
   k  k

 s      s
  ssssss`,
  },
  // Cattail: a cat with a cattail on its head and a spiked tail, sitting
  // on a lily pad.
  cattail: {
    pal: { a: '#f0c8e8', c: '#8a5a2e', g: STEM, k: EYE },
    art: art`
    |
   (#)
  /\_/\
 ( o.o )~>
  > ^ <
 (_____) `,
    ink: art`
    g
   ccc

   k k  cc

 ggggggg`,
  },

  // ================= ZOMBIES =================
  basic: {
    pal: ZOMBIE_PAL,
    art: art`
    ,,,
   (x_o)
~==/[V]\
   |   |
   /   \ `,
    ink: art`
    hhh
    k k
acccwrwc
   c   c
   p   p`,
  },
  cone: {
    pal: { ...ZOMBIE_PAL, o: '#f07f1e', d: '#ffd9b0' },
    art: art`
    /\
   /__\
   (x_o)
~==/[V]\
   |   |
   /   \ `,
    ink: art`
    oo
   oddo
    k k
acccwrwc
   c   c
   p   p`,
  },
  bucket: {
    pal: { ...ZOMBIE_PAL, m: '#8a9096', g: '#c4c9ce' },
    art: art`
   _____
   |___|
   (x_o)
~==/[V]\
   |   |
   /   \ `,
    ink: art`
   mmmmm
   ggggg
    k k
acccwrwc
   c   c
   p   p`,
  },
  pole: {
    pal: { ...ZOMBIE_PAL, y: '#e8c94a', R: '#d02a30', t: '#d9b44a' },
    art: art`
      ,,,
     (x_o)
----=/[I]\
     |   |
     /   \ `,
    ink: art`
      yyy
      k k
tttt RRwRR
     w   w
`,
  },
  football: {
    pal: { ...ZOMBIE_PAL, R: '#d0222c', g: '#d0d0d0', W: '#ededed' },
    art: art`
   .---.
  (=x_o)
 _[###]_
~==|#9#|
   |___|
   /   \ `,
    ink: art`
   RRRRR
  Rgk kR
 RRRRRRR
aRRRRWRR
   WWWWW
`,
  },
  // Football Zombie once its helmet is gone.
  footballBare: {
    pal: { ...ZOMBIE_PAL, R: '#d0222c', W: '#ededed' },
    art: art`
    ,,,
   (x_o)
 _[###]_
~==|#9#|
   |___|
   /   \ `,
    ink: art`
    hhh
    k k
 RRRRRRR
aRRRRWRR
   WWWWW
`,
  },
  // The rogue Bonk Choy: the same plant, angry red, facing left.
  roguebonk: {
    pal: { a: '#f0d0d0', g: '#c0304a', k: '#ff6f8a' },
    art: art`
   \\|//
   (\|/)
 @=(>_<)=@
   |  |
   |__| `,
    ink: art`
   ggggg
   ggggg
 gg kkk gg
`,
  },

  // ================= WORLD 2 ZOMBIES =================
  newspaper: {
    pal: { ...ZOMBIE_PAL, n: '#e9e4d6', d: '#8a8a8a' },
    art: art`
    ,,,
   (x_o)
 [NEWS]\
 [====]|
   /   \ `,
    ink: art`
    hhh
    k k
 nnnnnnc
 nddddnc
   p   p`,
  },
  // Ice Cube Zombie (world 3, not in the game yet): frozen in a block.
  icecube: {
    pal: { ...ZOMBIE_PAL, i: '#bfe6ff', I: '#7fc4f0' },
    art: art`
  .-----.
  |(x_o)|
~=|[V] |
  |_____|
   /   \ `,
    ink: art`
  iiiiiii
  iIk kIi
acIIwrwIi
  iiiiiii
   p   p`,
  },
  // Zomboni (world 3, not in the game yet): a zombie driving an ice machine.
  zomboni: {
    pal: { ...ZOMBIE_PAL, m: '#9aa7b8', d: '#4a4f58' },
    art: art`
  ,,,
 (x_o)_____
|=[V]=|   |
|_________|
 (O)   (O)`,
    ink: art`
  hhh
  k k mmmmm
mmwrwmm   m
mmmmmmmmmmm
 ddd   ddd`,
  },
  // World 3 water zombies (not in the game yet).
  // Scuba Zombie: goggles and a snorkel.
  scuba: {
    pal: { ...ZOMBIE_PAL, g: '#4ab0d8', y: '#f0c030', w: '#4a90c8' },
    art: art`
    ,,,  _
   (O_O)|
~==/[V]\|
   |   |
  ~~~~~~~ `,
    ink: art`
    hhh  y
   gggggy
acccwrwcy
   c   c
  wwwwwww`,
  },
  // A diving Scuba Zombie: only bubbles show.
  scubaUnder: {
    pal: { a: '#9fd8ff', w: '#4a90c8' },
    art: art`

    o
   o  O
  ~~~~~~~
 ~~~~~~~~~ `,
    ink: art`



  wwwwwww
 wwwwwwwww`,
  },
  // Shark Scuba: a Scuba Zombie in a grey shark suit, with a fin.
  sharkscuba: {
    pal: { ...ZOMBIE_PAL, c: '#6f7f90', f: '#9aa8b8', g: '#4ab0d8', y: '#f0c030', w: '#4a90c8' },
    art: art`
    /|   _
   (O_O)|
~==/[V]\|
  /|   |\
  ~~~~~~~ `,
    ink: art`
    ff   y
   gggggy
acccwrwcy
  cc   cc
  wwwwwww`,
  },
  // A diving Shark Scuba: just its fin.
  sharkUnder: {
    pal: { a: '#9aa8b8', w: '#4a90c8' },
    art: art`

     /|
  ~~/_|~~
 ~~~~~~~~~ `,
    ink: art`


  ww   ww
 wwwwwwwww`,
  },
  // Dolphin Rider: a zombie on a dolphin (nose to the left, like the zombies).
  dolphin: {
    pal: { ...ZOMBIE_PAL, d: '#7aa8c8', w: '#4a90c8' },
    art: art`
    ,,,
   (x_o)
  _/[V]\__
<'______/>
 ~~~~~~~~ `,
    ink: art`
    hhh
    k k
  dcwrwcdd
dddddddddd
 wwwwwwww`,
  },
  // Zomboctopus: a zombie wearing an octopus.
  octo: {
    pal: { ...ZOMBIE_PAL, o: '#b060c0' },
    art: art`
   .--.
  (o  o)
  /(x_o)\
~==/[V]\~
 ~/   \~ `,
    ink: art`
   oooo
  ok  ko
  o k k o
acccwrwco
 oc   co`,
  },
  // Rogue Cattail: the same cat, angry red.
  roguecat: {
    pal: { a: '#f0a0a0', c: '#c0304a', g: '#c0304a', k: '#ff6f8a' },
    art: art`
    |
   (#)
  /\_/\
 ( >.< )~>
  > ^ <
 (_____) `,
    ink: art`
    g
   ccc

   k k  cc

 ggggggg`,
  },
  // Bobsled Rider: a plain zombie in a bobsled helmet.
  rider: {
    pal: { ...ZOMBIE_PAL, b: '#7fb0e0' },
    art: art`
   .---.
   (x_o)
~==/[V]\
   |   |
   /   \ `,
    ink: art`
   bbbbb
    k k
acccwrwc
   c   c
   p   p`,
  },
  // Newspaper Zombie once its paper is gone: angry.
  newspaperMad: {
    pal: { ...ZOMBIE_PAL, R: '#ff4a3a' },
    art: art`
    ,,,
   (>_<)
~==/[V]\
   |   |
   /   \ `,
    ink: art`
    hhh
    RRR
acccwrwc
   c   c
   p   p`,
  },
  skeleton: {
    pal: { a: '#e8e4d8', k: '#ff6b6b' },
    art: art`
    ___
   (o_o)
 ~=/|=|\
    |=|
   /   \ `,
    ink: art`

    k k
`,
  },
  flag: {
    pal: { ...ZOMBIE_PAL, F: '#d0303a', s: '#c9b48a' },
    art: art`
 |~~~|,,,
 |___(x_o)
 |  /[V]\
 |  |   |
    /   \ `,
    ink: art`
 sFFFshhh
 sFFFs k k
 s  cwrwc
 s  c   c
    p   p`,
  },
  disco: {
    pal: { ...ZOMBIE_PAL, h: '#4a2e1e', w: '#f4f1ff', y: '#ffd86a' },
    art: art`
   .~~~.
   (x_o)
 \=/[*]\=/
   |   |
   /   \ `,
    ink: art`
   hhhhh
    k k
 aawwywwaa
   w   w
   p   p`,
  },
  dancer: {
    pal: { ...ZOMBIE_PAL, w: '#d9d2ff', y: '#ffd86a' },
    art: art`
    ,,,
   (x_o)
 \=/[*]\
   |   |
   /   \ `,
    ink: art`
    hhh
    k k
 aawwyww
   w   w
   p   p`,
  },
  // The rogue Peconalith: the same idol, angry red.
  // The same stone with angry brows and glowing red eyes.
  roguepeco: {
    pal: { a: '#e0a0a0', k: '#ff6f8a', m: '#c0304a', b: '#8a5a2e', w: '#f4f1e8' },
    art: art`
  .----.
 / \  / \
 | ()() |
 |      |
 | |  | |
~~~~o=o~~~ `,
    ink: art`

   m  m
   kkkk

   m  m
bbbbwwwbbb`,
  },
  grave: {
    pal: { a: '#8f949a', d: '#5f646a' },
    art: art`
   ____
  /    \
 | RIP  |
 |      |
_|______|_ `,
    ink: art`



 d      d
dddddddddd`,
  },
};
// World 2's regular Football Zombie looks like the Lawn's boss.
DRAWINGS.footballer = DRAWINGS.football;

// The drawing to use once a zombie's armor is gone.
const BARE = { cone: 'basic', bucket: 'basic', football: 'footballBare', footballer: 'footballBare', newspaper: 'newspaperMad', icecube: 'basic' };

// spriteKey(u): which drawing a battle unit uses right now.
function spriteKey(u) {
  if (u.blaze && u.id === 'sunflower') return 'solarblaze';   // other plants keep their own drawing
  if (u.id === 'sunshroom') return ['sunshroomS', 'sunshroom', 'sunshroomL'][u.stage];
  if (BARE[u.id] && u.armorMax > 0 && u.armor <= 0) return BARE[u.id];
  // A diving Scuba Zombie: just bubbles (a Shark Scuba shows its fin).
  if (u.diving) return u.id === 'sharkscuba' ? 'sharkUnder' : 'scubaUnder';
  return u.id;
}

// spriteHtml('sunflower'): the drawing as HTML, every character in its
// ink color. Characters next to each other with the same color share one
// <span>, which keeps the HTML small.
function spriteHtml(id) {
  const d = DRAWINGS[id];
  return d.art.map((line, i) => {
    let html = '', run = '', runColor = null;
    for (let j = 0; j < line.length; j++) {
      const color = d.pal[(d.ink[i] || '')[j]] || d.pal.a;
      if (color !== runColor && run) { html += `<span style="color:${runColor}">${esc(run)}</span>`; run = ''; }
      runColor = color;
      run += line[j];
    }
    if (run) html += `<span style="color:${runColor}">${esc(run)}</span>`;
    return html;
  }).join('\n');
}

// The big title letters on the title screen.
const TITLE_ART = [
  ' ___   _   ___ _  ____   __ _   ___ ___  ',
  '| _ ) /_\\ / __| |/ /\\ \\ / //_\\ | _ \\   \\ ',
  '| _ \\/ _ \\ (__| \' <  \\ V // _ \\|   / |) |',
  '|___/_/ \\_\\___|_|\\_\\  |_|/_/ \\_\\_|_\\___/ ',
  ' ___ ___    ___      __ _    ',
  '| _ ) _ \\  /_\\ \\    / /| |   ',
  '| _ \\   / / _ \\ \\/\\/ / | |__ ',
  '|___/_|_\\/_/ \\_\\_/\\_/  |____|',
];
