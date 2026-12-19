import { HskLevel } from './types';

export const COLORS = {
  background: '#F7F8F4',
  yellow: '#FFD34D',
  yellowSoft: '#FFF5D6',
  yellowLine: '#E9D695',
  ink: '#143E36',
  surface: '#FFFFFF',
  text: '#152E29',
  subtext: '#536760',
  line: '#DFE7E1',
  danger: '#A93434',
  success: '#096B53',
  mint: '#B0E6CF',
  mintSoft: '#E7F5ED',
};

export const LEVEL_META: Record<
  HskLevel,
  {
    accent: string;
    soft: string;
    sample: string;
    cumulativeWords: number;
    newWords: number;
  }
> = {
  1: { accent: '#775300', soft: '#FFF0A8', sample: '你', cumulativeWords: 300, newWords: 300 },
  2: { accent: '#8F4814', soft: '#FFD2A6', sample: '学', cumulativeWords: 500, newWords: 200 },
  3: { accent: '#9E3046', soft: '#FFC2CC', sample: '懂', cumulativeWords: 1000, newWords: 500 },
  4: { accent: '#5A46AC', soft: '#D7CEFF', sample: '旅', cumulativeWords: 2000, newWords: 1000 },
  5: { accent: '#0C6B5D', soft: '#B8EBE1', sample: '深', cumulativeWords: 3600, newWords: 1600 },
  6: { accent: '#2D5598', soft: '#C7D9FF', sample: '论', cumulativeWords: 5400, newWords: 1800 },
};
