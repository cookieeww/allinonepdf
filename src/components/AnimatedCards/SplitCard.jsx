import { useEffect, useRef } from 'react'
import gsap from 'gsap'

function SplitCard() {
  const ref = useRef(null)

  useEffect(() => {
    const context = gsap.context(() => {
      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.3 })
      timeline
        .fromTo(
          '[data-cursor]',
          { x: -24, y: -10, opacity: 0 },
          { x: 16, y: 18, opacity: 1, duration: 0.8, ease: 'power2.out' },
        )
        .to('[data-split-line]', { scaleY: 1.08, duration: 0.2, ease: 'power2.out' })
        .to('[data-page-left]', { x: -16, duration: 0.55, ease: 'power2.inOut' }, 'split')
        .to('[data-page-right]', { x: 16, duration: 0.55, ease: 'power2.inOut' }, 'split')
        .to('[data-cursor]', { scale: 0.88, duration: 0.12, yoyo: true, repeat: 1 }, 'split')
        .to('[data-page-left]', { x: 0, duration: 0.5, ease: 'power2.inOut' }, 'rejoin')
        .to('[data-page-right]', { x: 0, duration: 0.5, ease: 'power2.inOut' }, 'rejoin')
        .to('[data-cursor]', { opacity: 0, duration: 0.4, ease: 'power1.out' }, 'rejoin')
    }, ref)

    return () => context.revert()
  }, [])

  return (
    <div ref={ref} className="relative h-32 w-full">
      <div className="absolute inset-x-6 top-5 flex justify-center gap-0">
        <div
          data-page-left
          className="h-24 w-20 rounded-l-[1.4rem] rounded-r-md border border-charcoal/8 bg-white shadow-md"
        />
        <div
          data-page-right
          className="h-24 w-20 rounded-l-md rounded-r-[1.4rem] border border-charcoal/8 bg-white shadow-md"
        />
        <div
          data-split-line
          className="absolute left-1/2 top-2 h-20 w-px -translate-x-1/2 bg-clay/45"
        />
      </div>
      <svg
        data-cursor
        className="absolute left-1/2 top-11 h-8 w-8 text-charcoal"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M4 3.5V17l4.4-3.2 2.6 5.3 2-1-2.6-5.3 5.9-.7L4 3.5Z" />
      </svg>
    </div>
  )
}

export default SplitCard
