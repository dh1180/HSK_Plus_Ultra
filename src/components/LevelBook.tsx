import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { HskLevel } from '../types';

const paper = '#FFF4D6';
const red = '#ED5134';

// Keep each illustration inside the same binding and lower cover edge.
const covers = {
  1: {
    ground: '#88DEC2', binding: '#08604E', ribbon: red,
    art: <>
      <Circle cx={71} cy={31} r={19} fill={paper} />
      <Path fill="#34B292" d="M72 104Q78 84 97 77 84 84 80 104ZM61 104Q59 83 47 76 63 79 68 104Z" />
      <Path fill="#085B46" d="M20 104 29 77 39 79 32 104ZM30 74 38 47 46 49 40 76ZM39 44 49 9 53 10 47 46Z" />
      <Path fill="#085B46" d="M39 54Q52 36 77 31 48 45 39 63ZM32 78Q54 52 84 62 53 59 31 87Z" />
      <Path fill="#085B46" d="M48 36Q24 35 20 11 41 15 48 36ZM58 42Q63 18 87 15 79 34 58 42ZM62 38Q83 29 95 46 73 46 62 38ZM54 42Q73 44 74 66 57 56 54 42ZM39 71Q20 65 19 43 35 49 39 71ZM56 63Q71 64 76 89 57 79 56 63ZM47 69Q55 80 45 98 37 81 47 69Z" />
      <Path fill="#168568" d="M69 61Q87 55 96 72 80 73 69 61Z" />
    </>,
  },
  2: {
    ground: '#FFCA87', binding: '#9B4234', ribbon: '#20846D',
    art: <>
      <Path fill={paper} d="M13 25V16h7q4-12 12 0h4q5 0 5 5t-5 4ZM99 88H79q-7 0-7-5t7-5h5q4-11 11 0h4Z" />
      <Path fill="#BC2C27" d="M56 21C9 18 9 75 56 72 103 75 103 18 56 21Z" />
      <Path fill={red} d="M56 21C24 19 24 74 56 72 88 74 88 19 56 21Z" />
      <Path d="M49 22C31 28 31 64 49 71M63 22C81 28 81 64 63 71M56 22v49" fill="none" stroke="#FF9F50" strokeWidth={3.5} />
      <Path fill="#89312D" d="M54 1h4v14H54zM40 15h32v8H40ZM41 70h30v8H41Z" />
      <Path fill={red} d="M53 77h6v8l5 14H48l5-14Z" />
      <Circle cx={56} cy={84} r={5} fill="#FFF3AD" />
    </>,
  },
  3: {
    ground: '#B3E0F8', binding: '#28537F', ribbon: red,
    art: <>
      <Circle cx={72} cy={31} r={16} fill={red} />
      <Path fill="#6DAED7" d="M13 52Q22 46 27 34T40 42L50 58Q59 49 64 51T79 41L88 29Q93 23 99 31V92H13Z" />
      <Path fill="#327AB1" d="M13 64 29 48Q38 37 44 47T63 70L78 60 84 46Q87 41 89 47L99 60V95H13Z" />
      <Path fill={paper} d="M25 69H72C69 72 46 73 45 75S76 76 76 81L55 94H34Q69 84 59 82C51 81 28 80 33 76Q35 73 53 71H25Z" />
      <Path fill="#183F67" d="M13 53Q28 54 29 66T47 91Q76 84 85 71L99 60V97Q99 104 92 104H13ZM23 18Q29 15 34 20 37 13 45 13L35 26ZM40 29Q45 27 48 31 50 26 55 26L49 36Z" />
    </>,
  },
  4: {
    ground: '#FFD3D1', binding: '#A12C50', ribbon: '#DA3950',
    art: <>
      <Path fill="#672F49" d="M13 95 37 71 36 44 31 29 41 41 44 64 68 46 75 21 79 17 80 24 74 45 88 39 99 23 99 33 91 44 73 52 59 65 76 61 93 71 77 67 54 74 25 104H13Z" />
      <Path fill="#CE2656" d="M31 66C18 69 13 54 26 51 16 41 28 32 36 43 41 29 57 36 50 49 65 48 65 65 49 63 57 76 40 84 37 69ZM63 32C48 35 46 20 59 19 54 7 69 3 72 14 81 3 92 17 81 23 94 28 85 42 74 33 73 45 57 44 63 32Z" />
      <Path fill={paper} d="M65 84C53 81 59 67 69 72 71 58 86 63 82 76 95 71 101 87 86 89 94 101 79 104 74 94 65 103 55 92 65 84Z" />
      <Circle cx={38} cy={56} r={6} fill="#FFD967" />
      <Circle cx={70} cy={25} r={5} fill="#FFD967" />
      <Circle cx={76} cy={83} r={5} fill="#CE2656" />
      <Path fill="#CE2656" d="M36 33Q18 25 26 17T36 33ZM86 60Q87 45 95 50T86 60ZM44 94Q53 76 57 86T44 94Z" />
    </>,
  },
  5: {
    ground: '#FFD361', binding: '#985123', ribbon: '#166765',
    art: <>
      <Circle cx={77} cy={31} r={16} fill={paper} />
      <Path fill="#228F8C" d="M13 72Q45 67 59 72T99 71V97Q99 104 92 104H13Z" />
      <Path fill="#203B3A" d="M26 68Q51 76 92 64L80 80H35ZM54 11H58V76H54ZM76 33H79V73H76Z" />
      <Path fill="#E54B22" d="M55 14Q23 27 23 70L55 62ZM77 34Q61 43 60 65L77 60Z" />
      <Path fill="#903827" d="M31 36 55 26V30L29 40ZM25 50 55 40V44L24 54ZM23 64 55 54V58L23 67ZM63 50 77 44V47L62 53ZM61 58 77 52V55L60 61Z" />
      <Path fill={paper} d="M22 85Q30 81 63 85 51 90 22 85ZM50 95Q73 89 89 95 62 99 50 95Z" />
    </>,
  },
  6: {
    ground: '#BCAEF5', binding: '#503E87', ribbon: '#ED5538',
    art: <>
      <Circle cx={74} cy={31} r={20} fill={paper}/>
      <Path fill="#8675C5" d="M13 53Q25 48 37 69L59 74 99 42V93H13Z" />
      <Path fill="#342861" d="M52 11H56L58 25Q69 34 80 33L72 40H65V46Q76 54 84 52L77 60H68V66Q79 75 88 73L80 81H72V99H36V81H28L20 73Q29 75 40 66V60H31L24 52Q32 54 43 46V40H36L28 33Q39 34 50 25Z" />
      <Path fill="#342861" d="M13 83Q29 83 45 91 70 82 79 83T99 75V97Q99 104 92 104H13Z" />
      <Path fill="#FFCF58" d="M48 40h4v7h-4zM56 40h4v7h-4zM44 60h5v8h-5zM52 60h4v8h-4zM59 60h5v8h-5zM50 95V86Q50 80 54 80T58 86V95Z" />
    </>,
  },
} satisfies Record<HskLevel, { ground: string; binding: string; ribbon: string; art: React.ReactNode }>;

export function LevelBook({ level, size = 46 }: { level: HskLevel; size?: number }) {
  const { ground, binding, ribbon, art } = covers[level];
  const height = Math.round(size * 1.24);
  return (
    <View pointerEvents="none" aria-hidden style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox="0 0 100 124">
        <Path fill={binding} d="M1 97H99V114Q99 119 94 119H15Q1 119 1 106Z" />
        <Path fill={paper} d="M94 96V115H16Q6 115 6 108T16 96Z" />
        <Path fill="#E2D2AE" d="M94 99V110Q28 106 8 110V101Z" />
        <Path fill={ribbon} d="M66 102H79V123L72 118 66 123Z" />
        <Path fill={ground} d="M13 1H91Q99 1 99 9V97Q99 104 92 104H13Z" />
        {art}
        <Path fill={binding} d="M1 14Q1 1 14 1H15V104Q1 104 1 110Z" />
        <Path fill="white" opacity={0.22} d="M15 1H18V104H15ZM5 16Q5 8 9 7V100L5 102Z" />
      </Svg>
    </View>
  );
}
