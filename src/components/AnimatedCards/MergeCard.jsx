import { useEffect, useRef } from 'react'
import gsap from 'gsap'

function MergeCard() {
  const containerRef = useRef(null)

  useEffect(() => {
    const cards = gsap.utils.toArray('[data-merge-card]')
    const context = gsap.context(() => {
      gsap.set(cards, {
        transformOrigin: 'center center',
      })

      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.2 })
      timeline
        .to(cards[2], {
          y: -12,
          rotate: -8,
          duration: 0.5,
          ease: 'power2.out',
        })
        .to(cards[2], {
          y: 8,
          x: -40,
          rotate: -18,
          duration: 0.7,
          ease: 'power2.inOut',
        })
        .add(() => {
          const [last] = cards.splice(2, 1)
          cards.unshift(last)
          cards.forEach((card, index) => {
            containerRef.current.appendChild(card)
            gsap.set(card, {
              x: index * 14,
              y: index * 10,
              rotate: (index - 1) * 5,
              zIndex: 10 - index,
            })
          })
        })
        .to({}, { duration: 0.5 })
    }, containerRef)

    cards.forEach((card, index) => {
      gsap.set(card, {
        x: index * 14,
        y: index * 10,
        rotate: (index - 1) * 5,
        zIndex: 10 - index,
      })
    })

    return () => context.revert()
  }, [])

  return (
    <div ref={containerRef} className="relative h-32 w-full">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          data-merge-card
          className="absolute left-1/2 top-4 h-24 w-20 -translate-x-1/2 rounded-[1.4rem] border border-charcoal/8 bg-white shadow-md"
        >
          <div className="px-4 pt-4">
            <div className="h-2 w-8 rounded-full bg-clay/20" />
            <div className="mt-3 h-10 rounded-2xl bg-charcoal/[0.04]" />
          </div>
          <span className="absolute bottom-3 right-3 font-mono text-[10px] text-charcoal/35">PDF</span>
        </div>
      ))}
    </div>
  )
}

export default MergeCard
