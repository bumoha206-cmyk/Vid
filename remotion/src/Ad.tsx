import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';

export const Ad: React.FC = () => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 450], [1, 1.06], {extrapolateRight: 'clamp'});
  const opacity = interpolate(frame, [0, 15], [0, 1], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{background: '#0b0b0b', color: '#fff', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${scale})`, opacity, fontSize: 120, fontWeight: 900, direction: 'rtl'}}>
        إعلان
      </div>
    </AbsoluteFill>
  );
};
