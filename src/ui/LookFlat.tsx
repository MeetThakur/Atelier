import { View } from 'react-native';
import { PIECE_HEIGHT, PIECE_WIDTH } from '../constants';
import { bounds, type Placed } from '../lib/outfits';
import { Garment } from './Garment';

type Props = { placed: Placed[]; width: number; height: number; shadow?: 'none' | 'soft' | 'lifted' };

export function LookFlat({ placed, width, height, shadow = 'soft' }: Props) {
  const box = bounds(placed);
  const fit = Math.min(width / box.width, height / box.height);
  const left = (width - box.width * fit) / 2 - box.left * fit;
  const top = (height - box.height * fit) / 2 - box.top * fit;

  return (
    <View pointerEvents="none" style={{ width, height }}>
      {placed.map((piece) => {
        const w = PIECE_WIDTH * piece.scale * fit;
        const h = PIECE_HEIGHT * piece.scale * fit;
        const cx = left + (piece.x + PIECE_WIDTH / 2) * fit;
        const cy = top + (piece.y + PIECE_HEIGHT / 2) * fit;
        return (
          <Garment
            key={piece.id}
            uri={piece.image}
            shadow={shadow}
            style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: [{ rotate: `${piece.rotation}deg` }] }}
          />
        );
      })}
    </View>
  );
}
