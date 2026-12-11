import { useEffect, useMemo, useState } from 'react'
import { bindLook, bindZoom } from './lib/look'
import ExperienceCanvas from './components/ExperienceCanvas'
import { ControlBar, RoomNav, SectionDots, Loader, ModelLoadStatus, ModelErrors, DragHint, ZoomControls } from './components/Controls'
import HeroSection from './sections/HeroSection'
import BlueprintSection from './sections/BlueprintSection'
import ConstructionSection from './sections/ConstructionSection'
import InteriorSection from './sections/InteriorSection'
import WalkthroughSection from './sections/WalkthroughSection'
import ExteriorSection from './sections/ExteriorSection'

function webglOk() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } }
export default function App() {
  const [ready, setReady] = useState(false), gl = useMemo(webglOk, [])
  useEffect(() => { const a = bindLook(), b = bindZoom(); return () => { a(); b() } }, [])
  return (
    <>
      {gl ? <ExperienceCanvas onReady={() => setReady(true)} /> : <div className="fixed inset-0 grid place-items-center p-8 text-center text-white/60">This page needs WebGL to show the 3D apartment. The story below still reads fine.</div>}
      <Loader ready={ready || !gl} />
      <ModelLoadStatus />
      <div className="fixed left-4 top-[max(14px,env(safe-area-inset-top))] z-20 font-display text-xl">Halden Row<small className="block font-mono text-[10px] uppercase tracking-[.18em] text-bronze">Residence 14B</small></div>
      <DragHint /><ZoomControls /><ControlBar /><SectionDots /><RoomNav /><ModelErrors />
      <main id="track" className="relative z-10">
        <HeroSection />
        <BlueprintSection />
        <ConstructionSection />
        <InteriorSection />
        {/* <WalkthroughSection /> */}
        {/* <ExteriorSection /> */}
      </main>
    </>
  )
}
