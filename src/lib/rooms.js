import { anim, setUI } from './state'
import { goTo, stopTour } from './scroll'
import { S } from './timing'
// Scroll to the furnished cut-away state, then fly the camera into the chosen room.
export function selectRoom(k) {
  stopTour(); anim.room = k; anim.blendT = 1; setUI({ room: k })
  const pp = S(5, 0.99)[0]
  if (Math.abs(anim.target - pp) > 0.01) goTo(pp, 1.4)
}
