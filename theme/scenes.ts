import colors from './colors';

/** Each tab is a different place. */
export interface SceneColors {
  sky: string;
  /** Sun or moon. */
  light: string;
  cloud: string;
  far: string;
  near: string;
  ground: string;
  title: string;
  stars?: boolean;
}

export const scenes = {
  meadow: {
    sky: '#8fdcf2',
    light: colors.sun,
    cloud: '#ffffff',
    far: '#63bd8f',
    near: colors.grassDark,
    ground: colors.grass,
    title: colors.ink,
  },
  sunset: {
    sky: '#ffb27a',
    light: '#fff1b8',
    cloud: '#ffd9b0',
    far: '#e2718a',
    near: '#b85a8c',
    ground: '#f2a0a0',
    title: colors.ink,
  },
  beach: {
    sky: '#a5ecdf',
    light: colors.sun,
    cloud: '#ffffff',
    far: '#3fb3c9',
    near: '#2a93b5',
    ground: colors.sand,
    title: colors.ink,
  },
  night: {
    sky: '#352a63',
    light: '#fff1b8',
    cloud: '#4b3d85',
    far: '#4b3d85',
    near: '#5f4fa3',
    ground: '#8577c4',
    title: '#fff6da',
    stars: true,
  },
} satisfies Record<string, SceneColors>;

export type SceneName = keyof typeof scenes;
