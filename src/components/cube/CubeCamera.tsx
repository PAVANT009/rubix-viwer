import { useEffect } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/** Direction from the cube towards the default camera (shows U, F and R). */
const VIEW_DIRECTION = new THREE.Vector3(4.8, 4.2, 6.8).normalize();

/** Bounding sphere used to keep the whole cube comfortably in frame. */
const FIT_RADIUS = 2.72;
const FIT_MARGIN = 1.08;

/**
 * Sets up OrbitControls and a responsive camera. Dragging orbits, scrolling
 * zooms, and the camera distance is recalculated from the viewport aspect so
 * the cube stays framed on narrow screens.
 */
export const CubeCamera = () => {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const width = Math.max(size.width, 1);
    const height = Math.max(size.height, 1);
    const aspect = width / height;

    const verticalFov = THREE.MathUtils.degToRad(perspective.fov);
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
    const limitingFov = Math.min(verticalFov, horizontalFov);
    const distance = (FIT_RADIUS / Math.sin(limitingFov / 2)) * FIT_MARGIN;

    camera.position.copy(VIEW_DIRECTION).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
  }, [camera, size.height, size.width]);

  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.75}
      zoomSpeed={0.8}
      minDistance={6}
      maxDistance={20}
    />
  );
};
