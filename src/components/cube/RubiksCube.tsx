import { useCallback, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import type { Mat3 } from '../../types/cube';
import { CUBIE_IDS, FACE_NORMALS } from '../../engine/cubeState';
import { FACE_AXIS, getAnimationQuarterTurns } from '../../engine/cubeMoves';
import { useCubeStore } from '../../store/cubeStore';
import { Cubie } from './Cubie';
import { CubeCamera } from './CubeCamera';

const CUBIE_SPACING = 1;
const BASE_TURN_SECONDS = 0.3;
/** Never let a huge frame delta (e.g. after tab switch) skip an animation. */
const MAX_FRAME_DELTA = 0.05;

function easeInOutCubic(progress: number): number {
  if (progress < 0.5) return 4 * progress * progress * progress;
  return 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

function setMatrixFromMat3(matrix: THREE.Matrix4, m: Mat3): void {
  matrix.set(
    m[0], m[1], m[2], 0,
    m[3], m[4], m[5], 0,
    m[6], m[7], m[8], 0,
    0, 0, 0, 1,
  );
}

/**
 * Owns all 26 cubie objects and drives them from the store every frame.
 *
 * For normal frames each cubie gets its transform straight from the logical
 * cube state. While a queued turn is active, the 9 cubies in that face's
 * layer receive an extra rotation around the cube centre. When the rotation
 * reaches 90 degrees the store commits the exact integer move, producing the
 * same visual transform, so there is no pop when the animation hands over.
 */
const CubeModel = () => {
  const cubieRefs = useRef(new Map<number, THREE.Group>());
  const progressRef = useRef(0);
  const activeTurnIdRef = useRef<number | null>(null);

  const temps = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      baseQuat: new THREE.Quaternion(),
      animQuat: new THREE.Quaternion(),
      axis: new THREE.Vector3(),
      position: new THREE.Vector3(),
    }),
    [],
  );

  const registerCubie = useCallback(
    (id: number, group: THREE.Group | null) => {
      if (group) {
        cubieRefs.current.set(id, group);
      } else {
        cubieRefs.current.delete(id);
      }
    },
    [],
  );

  useFrame((_, rawDelta) => {
    let state = useCubeStore.getState();

    // Pull the next queued move as soon as the previous one has finished.
    if (!state.activeTurn && state.queue.length > 0) {
      state.beginNextTurn();
      state = useCubeStore.getState();
    }

    let turn = state.activeTurn;
    const previewMove = state.previewing && !turn ? state.solutionMoves[state.solutionIndex] : null;
    let animQuat: THREE.Quaternion | null = null;

    if (turn) {
      if (activeTurnIdRef.current !== turn.id) {
        activeTurnIdRef.current = turn.id;
        progressRef.current = 0;
      }

      const delta = Math.min(rawDelta, MAX_FRAME_DELTA);
      const duration = BASE_TURN_SECONDS / Math.max(0.25, state.animationSpeed);
      progressRef.current = Math.min(1, progressRef.current + delta / duration);

      if (progressRef.current >= 1) {
        state.completeActiveTurn(turn.id);
        state = useCubeStore.getState();
        turn = null;
        activeTurnIdRef.current = null;
        progressRef.current = 0;
      } else {
        const eased = easeInOutCubic(progressRef.current);
        const [nx, ny, nz] = FACE_NORMALS[turn.move.face];
        const angle =
          getAnimationQuarterTurns(turn.move) * (Math.PI / 2) * eased;
        temps.axis.set(nx, ny, nz);
        temps.animQuat.setFromAxisAngle(temps.axis, angle);
        animQuat = temps.animQuat;
      }
    } else if (previewMove) {
      const phase = (useCubeStore.getState().animationSpeed * performance.now() / 950) % (Math.PI * 2);
      const eased = (1 - Math.cos(phase)) / 2;
      const [nx, ny, nz] = FACE_NORMALS[previewMove.face];
      temps.axis.set(nx, ny, nz);
      temps.animQuat.setFromAxisAngle(temps.axis, getAnimationQuarterTurns(previewMove) * Math.PI / 2 * eased);
      animQuat = temps.animQuat;
    } else {
      activeTurnIdRef.current = null;
      progressRef.current = 0;
    }

    const displayMove = turn?.move ?? previewMove;
    const activeLayer = displayMove
      ? {
          axisIndex: FACE_AXIS[displayMove.face].axisIndex,
          layer: FACE_AXIS[displayMove.face].layer,
        }
      : null;

    for (const cubie of state.cube.cubies) {
      const group = cubieRefs.current.get(cubie.id);
      if (!group) continue;

      setMatrixFromMat3(temps.matrix, cubie.orientation);
      temps.baseQuat.setFromRotationMatrix(temps.matrix);
      temps.position.set(
        cubie.position[0] * CUBIE_SPACING,
        cubie.position[1] * CUBIE_SPACING,
        cubie.position[2] * CUBIE_SPACING,
      );

      const isMoving =
        activeLayer !== null &&
        animQuat !== null &&
        cubie.position[activeLayer.axisIndex] === activeLayer.layer;

      if (isMoving && animQuat) {
        temps.position.applyQuaternion(animQuat);
        group.quaternion.copy(animQuat).multiply(temps.baseQuat);
      } else {
        group.quaternion.copy(temps.baseQuat);
      }

      group.position.copy(temps.position);
    }
  });

  return (
    <>
      {CUBIE_IDS.map((id) => (
        <Cubie key={id} id={id} register={registerCubie} />
      ))}
    </>
  );
};

/**
 * The centerpiece 3D viewport. The Canvas itself is transparent so the
 * viewport's CSS backdrop gradient shows through behind the cube.
 */
export const RubiksCube = () => {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      camera={{ fov: 34, near: 0.1, far: 100, position: [5.6, 4.8, 7.6] }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#e6edff', '#0b0c12', 0.55]} />

      {/* Key light, cool rim light, and a low bounce light */}
      <directionalLight position={[6, 9, 7]} intensity={1.65} color="#ffffff" />
      <directionalLight position={[-7, 3, -5]} intensity={0.5} color="#8fb4ff" />
      <directionalLight position={[0, -5, 4]} intensity={0.25} color="#ffffff" />

      <CubeModel />
      <CubeCamera />

      <ContactShadows
        position={[0, -2.08, 0]}
        opacity={0.55}
        scale={11}
        blur={2.8}
        far={4.5}
        resolution={512}
        color="#000000"
      />
    </Canvas>
  );
};
