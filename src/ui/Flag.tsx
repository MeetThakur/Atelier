import { memo } from 'react';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';

type Props = { width: number; height: number; colors: string[]; empty: string; outline?: string };

export const Flag = memo(function Flag({ width: w, height: h, colors, empty, outline }: Props) {
  const r = w * 0.2;
  const id = `flag-${w}-${h}`;
  const shape = `M0 0H${w / 2 - r}A${r} ${r} 0 0 0 ${w / 2 + r} 0H${w}V${h}H0Z`;
  const bands = colors.length > 0 ? colors : [empty];
  const band = h / bands.length;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <ClipPath id={id}><Path d={shape} /></ClipPath>
      </Defs>
      {bands.map((color, i) => (
        <Rect key={i} x={0} y={i * band} width={w} height={band + 0.6} fill={color} clipPath={`url(#${id})`} />
      ))}
      {outline && <Path d={`M0.8 0.8H${w / 2 - r}A${r} ${r} 0 0 0 ${w / 2 + r} 0.8H${w - 0.8}V${h - 0.8}H0.8Z`} fill="none" stroke={outline} strokeWidth={1.6} />}
    </Svg>
  );
});
