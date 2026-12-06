import React from 'react';
import {Composition} from 'remotion';
import {Clean, type CleanPlan} from './Clean';

const EMPTY: CleanPlan = {title: 'empty', width: 1920, height: 1080, fps: 30, durationSec: 5, aroll: '', shots: [], lockups: []};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Clean"
    component={Clean}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={150}
    defaultProps={{plan: EMPTY}}
    calculateMetadata={({props}) => ({
      durationInFrames: Math.max(1, Math.round(props.plan.durationSec * props.plan.fps)),
      width: props.plan.width,
      height: props.plan.height,
      fps: props.plan.fps,
    })}
  />
);
