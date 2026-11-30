import StorySection from '../components/StorySection'
export default function ConstructionSection() {
  return (<>
    <StorySection index={2} eyebrow="Foundation" title="Slab, then shell."><p>A 250 mm structural slab sets the level. The exterior walls climb from it to 2.8 m.</p></StorySection>
    <StorySection index={3} align="right" eyebrow="Partitions" title="Rooms take shape."><p>Internal walls divide the plan, leaving door openings exactly where the layout needs them.</p></StorySection>
    <StorySection index={4} eyebrow="Openings" title="Glass, doors, ceiling."><p>Full-height glazing slides into the living room and balcony. The ceiling lowers on, lifts for a look inside, and returns before the tour.</p></StorySection>
  </>)
}
