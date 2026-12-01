import { useState } from 'react'
import StorySection from '../components/StorySection'
export default function ExteriorSection() {
  const [note, setNote] = useState('Halden Row is a fictional development created for this demo.')
  return (<>
    <StorySection index={8} eyebrow="Exterior" title="Out through the balcony."><p>The camera backs out over the glass to landscaped grounds, campus streets and neighboring buildings in late-afternoon light.</p></StorySection>
    <StorySection index={9} align="right" eyebrow="Residence 14B" title="Own the view.">
      <ul className="grid grid-cols-2 gap-x-6 gap-y-3 font-mono text-xs text-white/60">
        {[['96 m²', 'total area'], ['1', 'bedroom + balcony'], ['2.8 m', 'ceiling height'], ['4th', 'floor']].map(([a, b]) => <li key={b}><b className="block font-display text-3xl font-normal text-ink">{a}</b>{b}</li>)}
      </ul>
      <button className="rounded-full bg-bronze px-6 py-3 font-semibold tracking-wide text-[#15110b]" onClick={() => setNote('Demo only: no request was sent. Halden Row is a fictional development.')}>Book a private viewing</button>
      <p className="text-xs text-white/60">{note}</p>
    </StorySection>
  </>)
}
