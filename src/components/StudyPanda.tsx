import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { COLORS } from '../theme';

// An ornamental reading companion. No font or network asset is needed.
export function StudyPanda({ size, finished = false }: { size: number; finished?: boolean }) {
  const fur = '#192D2D';
  const glints = finished ? COLORS.success : COLORS.mint;
  return (
    <View pointerEvents="none" aria-hidden>
      <Svg width={size} height={Math.round(size * 0.8)} viewBox="0 0 160 128">
        <Circle cx="82" cy="68" r="55" fill={finished ? COLORS.yellowSoft : '#255247'} />
        <Path fill={COLORS.yellow} d="M26 17q1 10 10 11-9 2-10 11-2-9-10-11 8-1 10-11M137 68q2 9 10 10-9 2-10 10-2-9-10-10 8-2 10-10" />
        <Path fill={glints} d="M128 3q1 7 8 8-7 2-8 8-2-7-8-8 6-1 8-8M15 89q1 7 7 8-6 2-7 8-1-7-7-8 6-2 7-8"/>
        <Circle cx="13" cy="56" r="2.5" fill={glints} />
        <Circle cx="144" cy="37" r="2.5" fill={COLORS.yellow} />
        <G transform="rotate(7 81 69)">
          <Ellipse cx="81" cy="93" rx="42" ry="26" fill={fur} />
          <Circle cx="49" cy="38" r="15" fill={fur} />
          <Circle cx="114" cy="38" r="15" fill={fur} />
          <Path d="M36 65C37 38 55 24 81 24S124 39 126 65C129 88 106 98 81 98S33 88 36 65" fill="#FFFDF6" />
          <Ellipse cx="58" cy="63" rx="12" ry="15" transform="rotate(32 58 63)" fill={fur}/>
          <Ellipse cx="103" cy="63" rx="12" ry="15" transform="rotate(-32 103 63)" fill={fur}/>
          {finished ? (
            <Path d="M52 65q6-9 12 0m33 0q6-9 12 0" stroke="white" strokeWidth="3" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <Circle cx="60" cy="61" r="3.1" fill="white" />
              <Circle cx="100" cy="61" r="3.1" fill="white" />
            </>
          )}
          <Ellipse cx="47" cy="76" rx="6" ry="3.5" fill="#FFB29B"/>
          <Ellipse cx="114" cy="76" rx="6" ry="3.5" fill="#FFB29B"/>
          <Path d="M76 68q5-2 10 0-1 5-5 5t-5-5" fill={fur} />
          <Path d="M76 75q5 6 10 0" stroke={fur} strokeWidth="2.4" fill="none" strokeLinecap="round"/>
        </G>
        <G transform="rotate(-6 79 102)">
          <Path d="M39 79Q60 75 80 87Q99 75 121 79L119 109H41Z" fill="#FFFDF6" stroke="#DED8BE" strokeWidth="1.6"/>
          <Path d="M80 89Q55 80 34 83L40 115Q62 113 80 122Z" fill="#FFB731"/>
          <Path d="M80 89Q103 80 126 83L120 115Q98 113 80 122Z" fill={COLORS.yellow}/>
          <Path d="M80 90V120" stroke="#E99B21" strokeWidth="3"/>
          <Path d="M105 82v17l5-4 5 3V81" fill={COLORS.success} />
          <Ellipse cx="40" cy="100" rx="10" ry="12" fill={fur} transform="rotate(-38 40 100)"/>
          <Ellipse cx="120" cy="102" rx="10" ry="12" fill={fur} transform="rotate(36 120 102)"/>
        </G>
      </Svg>
    </View>
  );
}
