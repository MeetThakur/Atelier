import Svg, { Circle, Path } from 'react-native-svg';

const PATHS = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M4.5 12.5l5 5 10-11',
  search: 'M15.8 15.8L20.5 20.5',
  adjust: 'M4 8h9M19 8h1M4 16h1M11 16h9',
  left: 'M14.5 5.5L8 12l6.5 6.5',
  right: 'M9.5 5.5L16 12l-6.5 6.5',
  heart: 'M12 20.2C5.6 15.6 3.2 12.3 3.2 8.9 3.2 6.2 5.3 4.2 7.8 4.2c1.8 0 3.3 1 4.2 2.6.9-1.6 2.4-2.6 4.2-2.6 2.5 0 4.6 2 4.6 4.7 0 3.4-2.4 6.7-8.8 11.3z',
  shuffle: 'M3.5 7h3.2c1.6 0 3 .8 3.9 2.1l3 5.8c.9 1.3 2.3 2.1 3.9 2.1h3M3.5 17h3.2c1.4 0 2.6-.6 3.5-1.6M14 8.6c.9-1 2.1-1.6 3.5-1.6h3M18 4.4L20.6 7 18 9.6M18 14.4l2.6 2.6-2.6 2.6',
  camera: 'M3.5 8.2h3.9l1.5-2.7h6.2l1.5 2.7h3.9v11h-17z',
  photos: 'M3.5 5h17v14h-17zM4 16.4l4.6-4.6 4 4M11.8 15l3-3 5.2 5.2',
  trash: 'M4.5 6.8h15M9 6.5V4h6v2.5M6.3 7l.9 13h9.6l.9-13M10.2 10.8v5.6M13.8 10.8v5.6',
  share: 'M12 14.5V3.8M8 7.4l4-4 4 4M5 12v8.2h14V12',
  pencil: 'M4.2 19.8l.9-4.2L16.3 4.4l3.3 3.3L8.4 18.9zM13.8 6.9l3.3 3.3',
  undo: 'M8.6 5L4.4 9.2l4.2 4.2M4.8 9.2h9.4a5 5 0 015 5v0a5 5 0 01-5 5H9.4',
  front: 'M9 9h11v11H9zM4 15V4h11',
  back: 'M4 4h11v11H4zM20 9v11H9',
  hanger: 'M9.6 6.6a2.4 2.4 0 114 1.8c-.9.8-1.6 1.3-1.6 2.5L3.4 16.6c-.9.6-.5 1.9.6 1.9h16c1.1 0 1.5-1.3.6-1.9L12 10.9',
  bookmark: 'M6 4h12v16.4l-6-4.6-6 4.6z',
  grid2: 'M4 4h7v16H4zM13 4h7v16h-7z',
  grid3: 'M4 4h4v7H4zM10 4h4v7h-4zM16 4h4v7h-4zM4 13h4v7H4zM10 13h4v7h-4zM16 13h4v7h-4z',
  lift: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9l3-1.6L15 9v6.6H9z',
  board: 'M4 4h7v9H4zM14 4h6v6h-6zM14 13h6v7h-6zM4 16h7v4H4z',
  settings: '',
} as const;

export type IconName = keyof typeof PATHS;

type Props = { name: IconName; size?: number; color: string; filled?: boolean; weight?: number };

export function Icon({ name, size = 22, color, filled = false, weight = 1.7 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name] !== '' && <Path d={PATHS[name]} fill={filled ? color : 'none'} />}
      {name === 'search' && <Circle cx={10.6} cy={10.6} r={6.4} />}
      {name === 'camera' && <Circle cx={12} cy={13.4} r={3.3} />}
      {name === 'photos' && <Circle cx={15.6} cy={8.8} r={1.2} />}
      {name === 'adjust' && (
        <>
          <Circle cx={16} cy={8} r={2.6} />
          <Circle cx={8} cy={16} r={2.6} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Circle cx={5} cy={12} r={1.1} fill={color} />
          <Circle cx={12} cy={12} r={1.1} fill={color} />
          <Circle cx={19} cy={12} r={1.1} fill={color} />
        </>
      )}
    </Svg>
  );
}
