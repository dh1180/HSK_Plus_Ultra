import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { celebrating, reading } from '../panda';

export const StudyPanda = React.memo(function StudyPanda({ size, finished = false }: {
  size: number;
  finished?: boolean;
}) {
  return (
    <View pointerEvents="none" aria-hidden>
      <SvgXml xml={finished ? celebrating : reading} width={size} height={Math.round(size * 170 / 194)} />
    </View>
  );
});
