// import { Suspense } from 'react'
// import { Canvas } from '@react-three/fiber'
// import * as THREE from 'three'
// import ApartmentModel from './ApartmentModel'
// import BlueprintLayer from './BlueprintLayer'
// import LightingController from './LightingController'
// import CameraController from './CameraController'
// import ScrollAnimationController from './ScrollAnimationController'
// import InteractiveHotspots from './InteractiveHotspots'
// import FinalReveal from './FinalReveal'
// import Skyline from './Skyline'
// import HoverController from './HoverController'
// const mobile = typeof window !== 'undefined' && Math.min(innerWidth, innerHeight) < 700
// export default function ExperienceCanvas({ onReady }) {
//   return (
//     <div className="fixed inset-0 z-0">
//       <Canvas shadows dpr={mobile ? [1, 1.5] : [1, 2]} camera={{ fov: 42, near: 0.1, far: 300, position: [0, 17, 0.8] }}
//         gl={{ antialias: !mobile, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
//         onCreated={() => onReady?.()} aria-label="Interactive 3D model of apartment 14B">
//         <Suspense fallback={null}>
//           <ScrollAnimationController />
//           <CameraController />
//           <LightingController />
//           <BlueprintLayer />
//           <ApartmentModel />
//           <FinalReveal />
//           <Skyline />
//           <HoverController />
//           <InteractiveHotspots />
//         </Suspense>
//       </Canvas>
//     </div>
//   )
// }

import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import ApartmentModel from './ApartmentModel'
import BlueprintLayer from './BlueprintLayer'
import LightingController from './LightingController'
import CameraController from './CameraController'
import ScrollAnimationController from './ScrollAnimationController'
import InteractiveHotspots from './InteractiveHotspots'
import HoverController from './HoverController'
const mobile = typeof window !== 'undefined' && Math.min(innerWidth, innerHeight) < 700
export default function ExperienceCanvas({ onReady }) {
  return (
    <div className="fixed inset-0 z-0">
      <Canvas shadows dpr={mobile ? [1, 1.5] : [1, 2]} camera={{ fov: 42, near: 0.1, far: 300, position: [0, 17, 0.8] }}
        gl={{ antialias: !mobile, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
        onCreated={() => onReady?.()} aria-label="Interactive 3D model of apartment 14B">
        <Suspense fallback={null}>
          <ScrollAnimationController />
          <CameraController />
          <LightingController />
          <BlueprintLayer />
          <ApartmentModel />
          <HoverController />
          <InteractiveHotspots />
        </Suspense>
      </Canvas>
    </div>
  )
}