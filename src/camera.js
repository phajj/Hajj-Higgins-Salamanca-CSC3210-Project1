import * as THREE from "three";

/**
 * Creates the scene's perspective camera, looking at origin
 * @param {number} aspect: viewport aspect ratio (width / height)
 * @returns {THREE.PerspectiveCamera}
 */
export function createCamera(aspect) {
  const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 500);
  camera.position.z = 35;
  camera.lookAt(new THREE.Vector3(0, 0, 0));
  return camera;
}

/**
 * Measures how much of the z = 0 plane the camera can currently see
 * @param {THREE.PerspectiveCamera} camera the scene's camera, looking at the origin
 * @returns {{ halfWidth: number, halfHeight: number }} half the visible width and height, in world units
 */
export function getVisibleHalfSize(camera) {
  const distance = camera.position.z;
  const halfFieldOfView = THREE.MathUtils.degToRad(camera.fov) / 2;
  const halfHeight = distance * Math.tan(halfFieldOfView);
  const halfWidth = halfHeight * camera.aspect;

  return { halfWidth, halfHeight };
}
