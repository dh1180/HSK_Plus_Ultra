import { HskLevel } from './types';

export const COLORS = {
  background: '#FBFAF6',
  yellow: '#FFD451',
  yellowSoft: '#FFF5D6',
  yellowLine: '#E9D695',
  ink: '#1B2B2A',
  surface: '#FFFFFF',
  text: '#192B29',
  subtext: '#52635F',
  line: '#E3E6DF',
  danger: '#A93434',
  success: '#116A56',
  mint: '#AED7C6',
  mintSoft: '#F0F6F2',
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
  1: { accent: '#906800', soft: '#FFF0A8', sample: '你', cumulativeWords: 300, newWords: 300 },
  2: { accent: '#A85A17', soft: '#FFD2A6', sample: '学', cumulativeWords: 500, newWords: 200 },
  3: { accent: '#AF3E55', soft: '#FFC2CC', sample: '懂', cumulativeWords: 1000, newWords: 500 },
  4: { accent: '#7058BD', soft: '#D7CEFF', sample: '旅', cumulativeWords: 2000, newWords: 1000 },
  5: { accent: '#21796C', soft: '#B8EBE1', sample: '深', cumulativeWords: 3600, newWords: 1600 },
  6: { accent: '#3865B0', soft: '#C7D9FF', sample: '论', cumulativeWords: 5400, newWords: 1800 },
};
