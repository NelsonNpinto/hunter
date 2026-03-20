import React from 'react';
import {View, StyleSheet} from 'react-native';
import Svg, {G, Rect, Defs, LinearGradient, Stop} from 'react-native-svg';

interface CircularProgressProps {
  size?: number;
  progress: number;  // number of filled segments (e.g. 10)
  total: number;     // total segments (e.g. 19)
}

export default function CircularProgress({
  size = 290,
  progress,
  total,
}: CircularProgressProps) {
  const cx = size / 2;
  const cy = size / 2;

  // Pill segment dimensions (matching Figma: ~22.5w x 34.9h)
  const pillWidth = 22.5;
  const pillHeight = 35;
  const pillRx = pillWidth / 2; // fully rounded ends

  // Radius from center to pill center
  const orbitRadius = size / 2 - pillHeight / 2 - 4;

  // Gap between segments in degrees
  const gapDeg = 7;
  const segmentDeg = 360 / total - gapDeg;

  // Starting angle: top of circle (-90 degrees), going clockwise
  const startAngleDeg = -90;

  const segments = Array.from({length: total}, (_, i) => {
    const angleDeg = startAngleDeg + (360 / total) * i;
    const angleRad = (angleDeg * Math.PI) / 180;

    const x = cx + orbitRadius * Math.cos(angleRad);
    const y = cy + orbitRadius * Math.sin(angleRad);

    const isFilled = i < progress;

    return {x, y, angleDeg, isFilled, index: i};
  });

  return (
    <View style={[styles.container, {width: size, height: size}]}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="goldGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#db8310" />
            <Stop offset="100%" stopColor="#f8d57c" />
          </LinearGradient>
        </Defs>

        {segments.map(({x, y, angleDeg, isFilled, index}) => (
          <G
            key={index}
            rotation={angleDeg + 90} // +90 so pill's long axis aligns radially
            origin={`${x}, ${y}`}>
            <Rect
              x={x - pillWidth / 2}
              y={y - pillHeight / 2}
              width={pillWidth}
              height={pillHeight}
              rx={pillRx}
              ry={pillRx}
              fill={isFilled ? 'url(#goldGradient)' : '#e5e5e5'}
            />
          </G>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});