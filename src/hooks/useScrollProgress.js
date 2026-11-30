import { useFrame } from '@react-three/fiber'
import { anim } from '../lib/state'
// Runs `fn(p)` every frame with the smoothed scroll progress. Keeps animation out of React renders.
export function useScrollProgress(fn) { useFrame(() => fn(anim.p)) }
