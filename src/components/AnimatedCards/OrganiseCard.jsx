import { useEffect, useRef } from 'react'
import gsap from 'gsap'

function OrganiseCard() {
  const ref = useRef(null)

  useEffect(() => {
    const pages = gsap.utils.toArray('[data-page-thumb]')
    const positions = [
      { x: 0, y: 0 },
      { x: 58, y: 0 },
      { x: 0, y: 72 },
      { x: 58, y: 72 },
    ]

    const context = gsap.context(() => {
      pages.forEach((page, index) => {
        gsap.set(page, { ...positions[index] })
      })

      let activeIndex = 0
      const timeline = gsap.timeline({
        repeat: -1,
        repeatDelay: 0.35,
        onRepeat: () => {
          activeIndex = (activeIndex + 1) % pages.length
        },
      })

      timeline.add(() => {
        const fromIndex = activeIndex
        const toIndex = (activeIndex + 1) % pages.length
        const movingPage = pages[fromIndex]

        gsap.to(movingPage, {
          scale: 1.1,
          boxShadow: '0 20px 30px rgba(26,26,26,0.18)',
          duration: 0.35,
        })
        gsap.to(movingPage, {
          x: positions[toIndex].x,
          y: positions[toIndex].y,
          duration: 0.9,
          ease: 'power2.inOut',
        })
        gsap.to(pages[toIndex], {
          x: positions[fromIndex].x,
          y: positions[fromIndex].y,
          duration: 0.9,
          ease: 'power2.inOut',
        })
      })
      timeline.to({}, { duration: 1.45 })
      timeline.add(() => {
        const nextIndex = (activeIndex + 1) % pages.length
        ;[pages[activeIndex], pages[nextIndex]] = [pages[nextIndex], pages[activeIndex]]
        pages.forEach((page, index) => {
          gsap.set(page, {
            x: positions[index].x,
            y: positions[index].y,
            scale: 1,
            boxShadow: '0 10px 20px rgba(26,26,26,0.08)',
          })
        })
      })
    }, ref)

    return () => context.revert()
  }, [])

  return (
    <div ref={ref} className="relative h-36 w-full">
      {[1, 2, 3, 4].map((page) => (
        <div
          key={page}
          data-page-thumb
          className="absolute h-14 w-11 rounded-xl border border-charcoal/10 bg-white px-2 py-2 shadow-sm"
        >
          <div className="h-1.5 w-full rounded-full bg-charcoal/8" />
          <div className="mt-2 h-5 rounded-lg bg-charcoal/[0.04]" />
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] text-charcoal/35">
            {page}
          </span>
        </div>
      ))}
    </div>
  )
}

export default OrganiseCard
