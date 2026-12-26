import { HskLevel } from './types';

// Ink, warm paper, a yellow cover and a small amount of red printing ink.
export const COLORS = {
  background: '#F8F7F2',
  surface: '#FFFFFF',
  ink: '#222624',
  text: '#202422',
  subtext: '#62655F',
  muted: '#878A83',
  line: '#E6E5DF',
  paper: '#F2F1EC',
  yellow: '#FFDA50',
  yellowSoft: '#FFF3BD',
  yellowLine: '#E5BC2D',
  red: '#E84B31',
  danger: '#B63727',
  success: '#126450',
  mint: '#99D6B9',
  mintSoft: '#E6F4EB',
};

export const LEVEL_META: Record<HskLevel, {
  accent: string; soft: string; cumulativeWords: number; newWords: number;
}> = {
  1: { accent: '#10634D', soft: '#DBF0E5', cumulativeWords: 300, newWords: 300 },
  2: { accent: '#A33321', soft: '#FFE5D8', cumulativeWords: 500, newWords: 200 },
  3: { accent: '#265987', soft: '#DFEDFA', cumulativeWords: 1000, newWords: 500 },
  4: { accent: '#993659', soft: '#F9E2EA', cumulativeWords: 2000, newWords: 1000 },
  5: { accent: '#815300', soft: '#FFF0C6', cumulativeWords: 3600, newWords: 1600 },
  6: { accent: '#594599', soft: '#EDE6FA', cumulativeWords: 5400, newWords: 1800 },
};
