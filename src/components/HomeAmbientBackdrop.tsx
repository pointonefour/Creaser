import lightFold from '../assets/brand/fold-light.webp';
import darkFold from '../assets/brand/fold-dark.webp';
import { DielineDrift } from './DielineDrift';

export function HomeAmbientBackdrop() {
  return (
    <div className="home-backdrop" aria-hidden="true">
      <div className="home-gradient" />
      <div className="home-blobs">
        <span className="home-blob home-blob-1" />
        <span className="home-blob home-blob-2" />
        <span className="home-blob home-blob-3" />
      </div>
      <DielineDrift />
      <svg className="home-guides" viewBox="0 0 1000 40" preserveAspectRatio="none">
        <path className="guide-red" d="M0 16 H1000" vectorEffect="non-scaling-stroke" />
        <path className="guide-green" d="M0 23 H1000" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="home-fold">
        <img src={lightFold} className="fold-light" alt="" />
        <img src={darkFold} className="fold-dark" alt="" />
        <svg className="fold-stitches" viewBox="0 0 1139 1562" preserveAspectRatio="xMinYMid meet">
          <g>
            <path d="M31 760 L602 28 Q611 16 625 16 H1100 Q1120 16 1120 35 V209 Q1120 220 1107 229 L254 774" />
            <path d="M100 708 L1107 1334 Q1120 1342 1120 1358 V1529 Q1120 1545 1104 1545 H620 Q610 1545 601 1533 L29 802 Q19 789 30 776" />
          </g>
        </svg>
      </div>
    </div>
  );
}
