import React from 'react';
import {Composition} from 'remotion';
import {Reel1, R1_FRAMES} from './Reel1';
import {Reel2, R2_FRAMES} from './Reel2';
import {Reel3, R3_FRAMES} from './Reel3';
import {Still} from 'remotion';
import {DpWordmark, DpMonogram} from './ProfilePic';
const c = {fps: 30, width: 1080, height: 1920};
export const Root: React.FC = () => <>
  <Composition id="Reel1-TheITGuys" component={Reel1} durationInFrames={R1_FRAMES} {...c} />
  <Composition id="Reel2-AndThen" component={Reel2} durationInFrames={R2_FRAMES} {...c} />
  <Composition id="Reel3-PenFlick" component={Reel3} durationInFrames={R3_FRAMES} {...c} />
  <Still id="Dp-Wordmark" component={DpWordmark} width={1080} height={1080} />
  <Still id="Dp-Monogram" component={DpMonogram} width={1080} height={1080} />
</>;
