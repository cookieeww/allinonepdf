import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import MagneticButton from './MagneticButton'

function UploadGlyph() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" fill="none" className="text-cream">
      <rect x="8" y="8" width="38" height="38" rx="14" stroke="currentColor" strokeOpacity="0.35" />
      <path
        d="M27 35V18M27 18L20.5 24.5M27 18L33.5 24.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M18 38H36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function Hero() {
  const sectionRef = useRef(null)
  const contentRef = useRef(null)
  const [isHovering, setIsHovering] = useState(false)

  useEffect(() => {
    const context = gsap.context(() => {
      gsap.fromTo(
        '[data-hero-stagger]',
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1,
          ease: 'power3.out',
          stagger: 0.12,
          delay: 0.4,
        },
      )
    }, contentRef)

    return () => context.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="relative -mt-[100px] flex min-h-[100dvh] items-end overflow-hidden bg-hero-blend px-4 pb-10 pt-[100px] md:px-8 md:pb-14"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(242,240,233,0.08),transparent_28%),radial-gradient(circle_at_80%_0%,rgba(204,88,51,0.12),transparent_24%)]" />
      <div className="relative mx-auto grid w-full max-w-6xl items-end gap-8 pt-16 md:pt-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div ref={contentRef} className="max-w-3xl lg:pb-10">
          <div
            className={`rounded-6xl border border-dashed px-6 py-10 transition-all duration-500 ease-flourish md:px-10 md:py-12 ${
              isHovering
                ? 'border-cream shadow-[0_0_50px_rgba(242,240,233,0.12)]'
                : 'border-cream/20'
            }`}
            onDragOver={(event) => {
              event.preventDefault()
              setIsHovering(true)
            }}
            onDragLeave={() => setIsHovering(false)}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
          >
            <div data-hero-stagger className="mb-8 inline-flex rounded-full border border-cream/15 bg-cream/5 p-4">
              <UploadGlyph />
            </div>
            <h1
              data-hero-stagger
              className="max-w-3xl text-5xl font-semibold tracking-[-0.05em] text-cream md:text-7xl"
            >
              Drop your <em className="font-serif text-[1.08em] italic not-italic">Documents</em> here
            </h1>
            <p
              data-hero-stagger
              className="mt-6 max-w-xl text-base tracking-[-0.02em] text-cream/70 md:text-lg"
            >
              or click to browse — PDF, Word, Excel, PowerPoint supported
            </p>
            <div data-hero-stagger className="mt-8">
              <MagneticButton className="min-w-[188px]">Open Workspace</MagneticButton>
            </div>
          </div>
        </div>
        <div className="hidden h-full items-end justify-end lg:flex">
          <div className="rounded-6xl border border-cream/10 bg-cream/[0.03] p-6 backdrop-blur-sm">
            <div className="grid gap-3">
              {[
                'Merge, split, reorganise, and refine with tactile motion.',
                'Designed for beautiful workflows before the logic layer arrives.',
                'HashRouter-safe for GitHub Pages with a deployment-ready pipeline.',
              ].map((item, index) => (
                <div
                  key={item}
                  data-hero-stagger
                  className="rounded-[1.75rem] border border-cream/10 bg-cream/[0.04] px-5 py-4 text-sm text-cream/72"
                >
                  <span className="mr-3 font-mono text-[11px] text-cream/45">0{index + 1}</span>
                  <span className="text-cream/70">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
