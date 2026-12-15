import React from 'react';
import {AbsoluteFill} from 'remotion';
import {F} from './fonts';

const GREEN = '#00e676', BG = '#030508';

// Instagram crops to a circle: keep everything inside the middle ~80%.
const Base: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{background: BG, alignItems: 'center', justifyContent: 'center'}}>
    <AbsoluteFill style={{backgroundImage: `linear-gradient(${GREEN}14 2px, transparent 2px), linear-gradient(90deg, ${GREEN}14 2px, transparent 2px)`, backgroundSize: '90px 90px'}} />
    <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, ${GREEN}2a 0%, transparent 45%, #000 80%)`}} />
    {children}
  </AbsoluteFill>
);

// A: full wordmark, stacked
export const DpWordmark: React.FC = () => (
  <Base>
    <div style={{textAlign: 'center', lineHeight: 0.86}}>
      <div style={{fontFamily: F.G, fontWeight: 700, fontSize: 170, color: '#fff'}}>the</div>
      <div style={{fontFamily: F.G, fontWeight: 700, fontSize: 400, color: GREEN, letterSpacing: -10, textShadow: `0 0 70px ${GREEN}aa`}}>IT</div>
      <div style={{fontFamily: F.G, fontWeight: 700, fontSize: 170, color: '#fff'}}>guys</div>
    </div>
  </Base>
);

// B: terminal monogram  >IT_
export const DpMonogram: React.FC = () => (
  <Base>
    <div style={{fontFamily: F.M, fontWeight: 700, fontSize: 330, color: '#fff', letterSpacing: -14}}>
      <span style={{color: '#5a6375'}}>&gt;</span><span style={{color: GREEN, textShadow: `0 0 70px ${GREEN}aa`}}>IT</span><span style={{color: GREEN}}>_</span>
    </div>
  </Base>
);
