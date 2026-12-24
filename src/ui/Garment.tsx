import { memo } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';

type Props = {
  uri: string;
  shadow?: 'none' | 'soft' | 'lifted';
  style?: StyleProp<ViewStyle>;
  fit?: 'contain' | 'cover';
};

const SHADOWS = {
  soft: { offsetX: 0, offsetY: 5, standardDeviation: 7, color: 'rgba(0,0,0,0.20)' },
  lifted: { offsetX: 0, offsetY: 16, standardDeviation: 15, color: 'rgba(0,0,0,0.26)' },
};

export const Garment = memo(function Garment({ uri, shadow = 'none', style, fit = 'contain' }: Props) {
  const effect = shadow === 'none' ? null : SHADOWS[shadow];
  const shaded: ViewStyle | null = effect
    ? Platform.OS === 'ios'
      ? { shadowColor: '#000', shadowOpacity: shadow === 'soft' ? 0.2 : 0.26, shadowRadius: effect.standardDeviation, shadowOffset: { width: 0, height: effect.offsetY } }
      : { filter: [{ dropShadow: effect }] }
    : null;
  return (
    <View renderToHardwareTextureAndroid={shadow !== 'none'} style={[style, shaded]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit={fit} transition={shadow === 'none' ? 120 : 0} recyclingKey={uri} cachePolicy="memory-disk" />
    </View>
  );
});
