import { Image } from 'react-native';

const mark = require('../../assets/atelier-mark.png');

export function AtelierMark({ size, color }: { size: number; color: string }) {
  return (
    <Image
      source={mark}
      accessible={false}
      resizeMode="contain"
      style={{ width: size, height: size, tintColor: color }}
    />
  );
}
