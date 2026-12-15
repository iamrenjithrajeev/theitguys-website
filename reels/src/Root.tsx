import React from 'react';
import {Composition} from 'remotion';
import {Reel1, R1_FRAMES} from './Reel1';
import {Reel2, R2_FRAMES} from './Reel2';
import {Reel3, R3_FRAMES} from './Reel3';
import {Still} from 'remotion';
import {StyleDrone} from './StyleDrone';
import {DroneReel, DRONE_FRAMES} from './DroneReel';
import {Day3, D3_FRAMES} from './Day3';
import {DpWordmark, DpMonogram} from './ProfilePic';
const c = {fps: 30, width: 1080, height: 1920};
export const Root: React.FC = () => <>
  <Composition id="Reel1-TheITGuys" component={Reel1} durationInFrames={R1_FRAMES} {...c} />
  <Composition id="Reel2-AndThen" component={Reel2} durationInFrames={R2_FRAMES} {...c} />
  <Composition id="Reel3-PenFlick" component={Reel3} durationInFrames={R3_FRAMES} {...c} />
  <Composition id="Drone-HowItFlies" component={DroneReel} durationInFrames={DRONE_FRAMES} {...c} />
  <Composition id="Style-Drone" component={StyleDrone} durationInFrames={3} {...c} />
      <Composition id="Day3-Drone" component={Day3} durationInFrames={D3_FRAMES} {...c} />
  <Still id="Dp-Wordmark" component={DpWordmark} width={1080} height={1080} />
  <Still id="Dp-Monogram" component={DpMonogram} width={1080} height={1080} />
</>;
