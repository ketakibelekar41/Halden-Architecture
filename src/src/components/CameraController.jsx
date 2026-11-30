import { useCameraAnimation } from '../hooks/useCameraAnimation'
// Drives the perspective camera along the Catmull-Rom path in animations/cameraTimeline.js
// (and blends to a room view when a hotspot / room button is used).
export default function CameraController() { useCameraAnimation(); return null }
