import colors from './colors';

/** Pixel art as text: one character is one pixel, a dot is empty. */
export interface Sprite {
  rows: string[];
  palette: Record<string, string>;
}

const raccoonPalette = {
  K: colors.ink,
  G: '#9a9cb8',
  L: '#e4e6f2',
  D: '#4d4668',
  W: '#ffffff',
  R: colors.berry,
};

const raccoonBody = [
  '..KKK......KKK......',
  '.KLGLK....KLGLK.....',
  '.KGGGKKKKKKGGGK.....',
  '.KGGGGGDDGGGGGK.....',
  '.KLLLLGDDGLLLLK.....',
  '.KDDDDLDDLDDDDK.....',
  'KDDWKDLGGLDWKDDK....',
  'KDDKKDLLLLDKKDDK....',
  '.KLDDLLKKLLDDLK.KK..',
  '..KKLLLLLLLLKK.KDDK.',
  '...KRRRRRRRRK..KGGK.',
  '..KGKRRRRRRKGK.KDDK.',
  '..KGKGLLLLGKGKKGGK..',
  '...KKGLLLLGKKKDDK...',
];

const raccoon = (feet: string[]): Sprite => ({
  rows: [...raccoonBody, ...feet],
  palette: raccoonPalette,
});

export const raccoonStand = raccoon(['....KDDKKDDKKKK.....', '....KKKK.KKK........']);
export const raccoonStepLeft = raccoon(['....KDDKKDDKKKK.....', '....KKK..KDK........', '..........K.........']);
export const raccoonStepRight = raccoon(['....KDDKKDDKKKK.....', '....KDK..KKK........', '.....K..............']);

export const flag: Sprite = {
  rows: [
    'KK........',
    'KRRKKK....',
    'KRRRRRKKK.',
    'KRRRRRRRRK',
    'KRRRRRKKK.',
    'KRRKKK....',
    'KK........',
    'KK........',
    'KK........',
    'KK........',
  ],
  palette: { K: colors.ink, R: colors.berry },
};

export const boot: Sprite = {
  rows: [
    '..KKKKKK....',
    '..KSSSSK....',
    '..KRRRRK....',
    '..KRRRRK....',
    '..KRRWRK....',
    '..KRRRRKKK..',
    '..KRRWRRRRK.',
    '..KRRRRRRRRK',
    '..KRRRRRRRRK',
    '..KSSSSSSSSK',
    '..KKKKKKKKKK',
    '............',
  ],
  palette: { K: colors.ink, R: colors.berry, S: colors.sand, W: '#ffffff' },
};

export const book: Sprite = {
  rows: [
    '............',
    '.KKKK..KKKK.',
    'KWWWWKKWWWWK',
    'KWLLWWWWLLWK',
    'KWWWWKKWWWWK',
    'KWLLWKKWLLWK',
    'KWWWWKKWWWWK',
    'KWLLWKKWLLWK',
    'KBBBWKKWBBBK',
    '.KKKBBBBKKK.',
    '....KKKK....',
    '............',
  ],
  palette: { K: colors.ink, W: '#ffffff', L: '#b9aecb', B: colors.sea },
};

export const ruler: Sprite = {
  rows: [
    '.......KKK..',
    '......KYYYK.',
    '.....KYKYYYK',
    '....KYYYKYYK',
    '...KYKYYYYK.',
    '..KYYYKYYK..',
    '.KYKYYYYK...',
    'KYYYKYYK....',
    'KYYYYYK.....',
    '.KYYYK......',
    '..KKK.......',
    '............',
  ],
  palette: { K: colors.ink, Y: colors.sun },
};

export const lens: Sprite = {
  rows: [
    '...KKKKK....',
    '..KBBBBBK...',
    '.KBWWBBBBK..',
    '.KBWBBBBBK..',
    '.KBBBBBBBK..',
    '.KBBBBBBBK..',
    '..KBBBBBK...',
    '...KKKKKSK..',
    '.......KSSK.',
    '........KSSK',
    '.........KSK',
    '..........K.',
  ],
  palette: { K: colors.ink, B: '#8fdcf2', W: '#ffffff', S: colors.sandDark },
};
