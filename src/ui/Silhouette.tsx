import Svg, { Path } from 'react-native-svg';
import type { Role } from '../lib/roles';

const SHAPES: Record<Role, { box: string; d: string }> = {
  top: { box: '0 0 200 190', d: 'M70 8c8 14 20 20 30 20s22-6 30-20l34 14c6 3 10 8 12 14l20 52-34 16-10-22v100c0 4-3 6-6 6H54c-3 0-6-2-6-6V82l-10 22L4 88l20-52c2-6 6-11 12-14z' },
  bottom: { box: '0 0 140 230', d: 'M22 4h96c3 0 5 2 5 5l11 214c0 3-2 5-5 5H92c-3 0-5-2-5-4L71 86c0-2-2-2-2 0L53 224c0 2-2 4-5 4H11c-3 0-5-2-5-5L17 9c0-3 2-5 5-5z' },
  full: { box: '0 0 170 290', d: 'M52 6c4 26 18 40 33 40s29-14 33-40h14l-6 74c-1 14 2 24 7 36l30 160c1 5-2 8-7 8H14c-5 0-8-3-7-8l30-160c5-12 8-22 7-36L38 6z' },
  shoes: { box: '0 0 220 110', d: 'M10 20c18 10 40 8 56-6l18 4 46 40c12 8 30 12 54 14 18 2 28 10 28 24v4c0 3-2 5-5 5H12c-4 0-6-2-6-6V26c0-4 1-7 4-6z' },
  extra: { box: '0 0 160 170', d: 'M20 62h120c4 0 7 3 7 7l9 88c0 5-3 9-8 9H12c-5 0-8-4-8-9l9-88c0-4 3-7 7-7zM50 62C50 26 62 6 80 6s30 20 30 56H98c0-28-7-44-18-44S62 34 62 62z' },
};

export function Silhouette({ role, width, height, color }: { role: Role; width: number; height: number; color: string }) {
  const { box, d } = SHAPES[role];
  return (
    <Svg width={width} height={height} viewBox={box} preserveAspectRatio="xMidYMid meet">
      <Path d={d} fill={color} fillRule="evenodd" />
    </Svg>
  );
}
