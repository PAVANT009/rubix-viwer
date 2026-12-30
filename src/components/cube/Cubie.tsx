import { memo, useCallback, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { FaceColor } from '../../types/cube';
import { getLocalStickers, idToHome } from '../../engine/cubeState';

/** Body and sticker dimensions, tuned to read like a real speed cube. */
const BODY_SIZE = 0.97;
const STICKER_SIZE = 0.86;
const STICKER_CORNER_RADIUS = 0.06;
const STICKER_OFFSET = BODY_SIZE / 2 + 0.004;

const STICKER_COLORS: Record<FaceColor, string> = {
  U: '#f4f6fb', // white
  D: '#ffd60a', // yellow
  F: '#00a35c', // green
  B: '#0b63e5', // blue
  R: '#e0233b', // red
  L: '#ff6a13', // orange
};

/** Euler rotation that maps the sticker's +z normal onto each face normal. */
const STICKER_ROTATIONS: Record<string, [number, number, number]> = {
  '1,0,0': [0, Math.PI / 2, 0],
  '-1,0,0': [0, -Math.PI / 2, 0],
  '0,1,0': [-Math.PI / 2, 0, 0],
  '0,-1,0': [Math.PI / 2, 0, 0],
  '0,0,1': [0, 0, 0],
  '0,0,-1': [0, Math.PI, 0],
};

function createRoundedRectShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const shape = new THREE.Shape();
  const left = -width / 2;
  const right = width / 2;
  const bottom = -height / 2;
  const top = height / 2;

  shape.moveTo(left + radius, bottom);
  shape.lineTo(right - radius, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + radius);
  shape.lineTo(right, top - radius);
  shape.quadraticCurveTo(right, top, right - radius, top);
  shape.lineTo(left + radius, top);
  shape.quadraticCurveTo(left, top, left, top - radius);
  shape.lineTo(left, bottom + radius);
  shape.quadraticCurveTo(left, bottom, left + radius, bottom);

  return shape;
}

/** One shared flat rounded sticker geometry for all 54 stickers. */
const STICKER_GEOMETRY = new THREE.ShapeGeometry(
  createRoundedRectShape(STICKER_SIZE, STICKER_SIZE, STICKER_CORNER_RADIUS),
  8,
);

interface CubieProps {
  id: number;
  register: (id: number, group: THREE.Group | null) => void;
}

/**
 * A single visible cubie: a rounded black plastic body with its coloured
 * stickers. The parent `RubiksCube` updates the group's position and
 * orientation every frame from the logical cube state.
 */
const CubieComponent = ({ id, register }: CubieProps) => {
  const stickers = useMemo(() => getLocalStickers(id), [id]);
  const home = useMemo(() => idToHome(id), [id]);

  const setRef = useCallback(
    (group: THREE.Group | null) => {
      register(id, group);
    },
    [id, register],
  );

  return (
    <group ref={setRef} position={home}>
      <RoundedBox
        args={[BODY_SIZE, BODY_SIZE, BODY_SIZE]}
        radius={0.065}
        smoothness={4}
      >
        <meshPhysicalMaterial
          color="#0b0c0f"
          roughness={0.38}
          metalness={0.18}
          clearcoat={0.35}
          clearcoatRoughness={0.35}
        />
      </RoundedBox>

      {stickers.map((sticker) => {
        const [nx, ny, nz] = sticker.normal;
        const rotation = STICKER_ROTATIONS[`${nx},${ny},${nz}`];
        return (
          <mesh
            key={`${nx},${ny},${nz}`}
            geometry={STICKER_GEOMETRY}
            position={[
              nx * STICKER_OFFSET,
              ny * STICKER_OFFSET,
              nz * STICKER_OFFSET,
            ]}
            rotation={rotation}
          >
            <meshPhysicalMaterial
              color={STICKER_COLORS[sticker.color]}
              roughness={0.3}
              metalness={0.03}
              clearcoat={0.55}
              clearcoatRoughness={0.22}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
};

export const Cubie = memo(CubieComponent);
