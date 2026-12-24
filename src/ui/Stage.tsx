import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { hexToUnit } from '../lib/oklch';

const source = Skia.RuntimeEffect.Make(`
uniform float2 size;
uniform float2 origin;
uniform float progress;
uniform float3 before;
uniform float3 after;

float hash(float2 p) {
  p = fract(p * float2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1, 0)), f.x), mix(hash(i + float2(0, 1)), hash(i + float2(1, 1)), f.x), f.y);
}
float cloud(float2 p) {
  return noise(p) * 0.55 + noise(p * 2.1 + 9.0) * 0.28 + noise(p * 4.3 + 21.0) * 0.17;
}
half4 main(float2 p) {
  float w = size.x;
  float reach = length(size) * 1.12;
  float2 warp = float2(cloud(p / (w * 0.32)), cloud(p / (w * 0.32) + 40.0)) - 0.5;
  float d = distance(p + warp * w * 0.42, origin);
  float front = progress * (reach + w * 0.3) - w * 0.1;
  float soak = smoothstep(front + w * 0.13, front - w * 0.10, d);
  float3 color = mix(before, after, soak);
  color -= soak * (1.0 - soak) * 0.16;

  float2 uv = p / size;
  float lamp = 1.0 - length((uv - float2(0.5, 0.34)) * float2(0.95, 0.72));
  color *= mix(0.915, 1.05, smoothstep(0.12, 1.0, lamp));
  color += (hash(p * 1.7) - 0.5) * 0.016;
  return half4(half3(clamp(color, 0.0, 1.0)), 1.0);
}`)!;

type Props = { color: string; originY?: number };

export function Stage({ color, originY = 0.42 }: Props) {
  const reduced = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const progress = useSharedValue(1);
  const before = useSharedValue(hexToUnit(color));
  const after = useSharedValue(hexToUnit(color));
  const origin = useSharedValue(originY);

  useEffect(() => {
    const next = hexToUnit(color);
    const current = after.get();
    if (next.every((v, i) => Math.abs(v - current[i]) < 0.002)) return;
    before.set(progress.get() > 0.5 ? current : before.get());
    after.set(next);
    origin.set(originY);
    progress.set(0);
    progress.set(withTiming(1, { duration: reduced ? 0 : 950, easing: Easing.bezier(0.3, 0.05, 0.2, 1) }));
  }, [color, originY, reduced, before, after, origin, progress]);

  const { width, height } = size;
  const uniforms = useDerivedValue(() => ({
    size: [Math.max(width, 1), Math.max(height, 1)],
    origin: [width / 2, height * origin.get()],
    progress: progress.get(),
    before: before.get(),
    after: after.get(),
  }), [width, height]);

  const onLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const { width: w, height: h } = nativeEvent.layout;
    if (w !== width || h !== height) setSize({ width: w, height: h });
  };

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }]} onLayout={onLayout}>
      {width > 0 && (
        <Canvas style={{ width, height }}>
          <Fill>
            <Shader source={source} uniforms={uniforms} />
          </Fill>
        </Canvas>
      )}
    </View>
  );
}
