import React from 'react';
import {Composition} from 'remotion';
import {Ad} from './Ad';
import timeline from './timeline.json';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Ad"
    component={Ad}
    durationInFrames={timeline.total}
    fps={timeline.fps}
    width={1080}
    height={1920}
  />
);
