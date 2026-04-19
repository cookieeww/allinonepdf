import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import ToolCard from './ToolCard'

gsap.registerPlugin(ScrollTrigger)

function ToolGrid({ tools }) {
  const sectionRef = useRef(null)

  useEffect(() => {
    const context = gsap.context(() => {
      gsap.fromTo(
        '[data-tool-card]',
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.06,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 70%',
          },
        },
      )
    }, sectionRef)

    return () => context.revert()
  }, [])

  return (
    <section
      id="tools"
      ref={sectionRef}
      className="relative scroll-mt-28 bg-cream px-4 py-24 md:px-8 md:py-28"
    >
      <div className="absolute inset-0 bg-section-glow opacity-80" />
      <div className="relative mx-auto max-w-6xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-charcoal/45">
          21 visual tools
        </p>
        <h2 className="mt-4 text-4xl font-semibold tracking-[-0.05em] text-charcoal md:text-6xl">
          Choose your <span className="font-serif italic">Instrument</span>
        </h2>
        <div className="mt-12 grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6">
          {tools.map((tool) => (
            <div key={tool.slug} data-tool-card>
              <ToolCard tool={tool} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default ToolGrid
