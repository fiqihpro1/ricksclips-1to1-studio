// Linear cross-dissolve compositor between moving 3D shots (P037, P038, P043, P121).
// Both shots remain live and in motion during the dissolve, while captions render above at 100% opacity (P118).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { evalActiveShots, type ShotSpec } from "./director";

export function ShotCrossDissolve<S extends string>({
  shots,
  renderShot,
}: {
  shots: ShotSpec<S>[];
  renderShot: (shot: ShotSpec<S>, globalF: number) => React.ReactNode;
}) {
  const F = useCurrentFrame();
  const state = evalActiveShots(shots, F);

  if (!state.outgoing) {
    return <AbsoluteFill>{renderShot(state.primary, F)}</AbsoluteFill>;
  }

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: 1 }}>{renderShot(state.outgoing, F)}</AbsoluteFill>
      <AbsoluteFill style={{ opacity: state.blend }}>{renderShot(state.primary, F)}</AbsoluteFill>
    </AbsoluteFill>
  );
}
