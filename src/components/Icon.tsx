import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../theme';

const paths = {
  home: 'M3 10 10.3 3.9Q12 2.4 13.7 3.9L21 10V19Q21 21 19 21H15V15Q15 14 14 14H10Q9 14 9 15V21H5Q3 21 3 19Z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  stats: 'M4 20V10M12 20V4M20 20V14',
  chart: 'M3 3v16a2 2 0 0 0 2 2h16M7 14l4-5 4 3 6-8',
  right: 'm9 5 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  down: 'm5 9 7 7 7-7',
  up: 'm5 15 7-7 7 7',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  check: 'm4 12 5 5L20 6',
  book: 'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
  layers: 'm2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  repeat: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  speaker: 'M3 9h4l6-5v16l-6-5H3zM16.5 9a5 5 0 0 1 0 6M19 5.5a9 9 0 0 1 0 13',
  settings: 'M10 2h4l.7 2.6 2 .95 2.7-.8 2 3.5-2 2.2v3.1l2 2.2-2 3.5-2.7-.8-2 .95L14 22h-4l-.7-2.6-2-.95-2.7.8-2-3.5 2-2.2v-3.1l-2-2.2 2-3.5 2.7.8 2-.95zM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
  star: 'm12 2 3.05 6.5 7.05 1-5.1 5 .95 7L12 18l-5.95 3.5.95-7-5.1-5 7.05-1z',
  download: 'M3 15v4q0 2 2 2h14q2 0 2-2v-4M12 3v13m-5-5 5 5 5-5',
  upload: 'M3 15v4q0 2 2 2h14q2 0 2-2v-4M12 16V3M7 8l5-5 5 5',
  shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 11.5l2.5 2.6 4.8-5',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 13q.2 2 2 2h8q1.8 0 2-2l1-13M10 10v7M14 10v7',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14M12 17h.01',
  external: 'M19 13v6q0 2-2 2H5q-2 0-2-2V7q0-2 2-2h6M14 3h7v7M11 13 21 3',
  target: 'M21 12a9 9 0 1 1-9-9M16.5 12a4.5 4.5 0 1 1-4.5-4.5M12 12l9-9M17 3v4h4',
  alert: 'M10.3 4q1.7-3 3.4 0l8.2 14.2q1 2.3-1.6 2.3H3.7q-2.6 0-1.6-2.3zM12 9v4.5M12 17h.01',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 8h.01M12 11v5',
  folder: 'M2 6q0-2 2-2h5l2 3h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, color = COLORS.subtext }: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return (
    <View pointerEvents="none" aria-hidden>
      <Svg viewBox="0 0 24 24" width={size} height={size}>
        <Path d={paths[name]} fill="none" stroke={color} strokeWidth={name === 'stats' ? 3.6 : 2}
          strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}
