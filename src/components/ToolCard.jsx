import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import MergeCard from './AnimatedCards/MergeCard'
import SplitCard from './AnimatedCards/SplitCard'
import OrganiseCard from './AnimatedCards/OrganiseCard'

function ToolIcon({ slug }) {
  const common = 'h-14 w-14 rounded-[1.25rem] border border-charcoal/8 bg-white/65 p-3'

  if (slug === 'merge-pdf') return <MergeCard />
  if (slug === 'split-pdf') return <SplitCard />
  if (slug === 'organise-pdf') return <OrganiseCard />

  return (
    <div className={`${common} flex items-center justify-center`}>
      <svg viewBox="0 0 48 48" className="h-full w-full text-charcoal" fill="none">
        {iconPaths[slug]}
      </svg>
    </div>
  )
}

const iconPaths = {
  'rotate-pdf': (
    <>
      <path d="M28 12a12 12 0 1 0 8.49 3.51" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 8h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'crop-pdf': (
    <>
      <path d="M15 10v22a3 3 0 0 0 3 3h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 15h18a3 3 0 0 1 3 3v20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'grayscale-pdf': (
    <>
      <circle cx="24" cy="24" r="12" stroke="currentColor" strokeWidth="2" />
      <path d="M24 12a12 12 0 0 1 0 24Z" fill="currentColor" fillOpacity="0.16" />
    </>
  ),
  'pdf-to-image': (
    <>
      <rect x="10" y="12" width="18" height="24" rx="4" stroke="currentColor" strokeWidth="2" />
      <rect x="24" y="18" width="14" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="29" cy="23" r="2" fill="currentColor" />
      <path d="M25 30l3-3 4 4 2-2 2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'image-to-pdf': (
    <>
      <rect x="9" y="14" width="16" height="18" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M30 12v24M26 16l4-4 4 4M26 32l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'word-to-pdf': (
    <>
      <rect x="10" y="10" width="14" height="28" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M29 16h9M29 24h9M29 32h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="m13 17 2.5 14 2.5-8 2.5 8 2.5-14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'excel-to-pdf': (
    <>
      <rect x="10" y="10" width="14" height="28" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M28 14h10M28 21h10M28 28h10M28 35h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="m14 18 6 12M20 18l-6 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'powerpoint-to-pdf': (
    <>
      <circle cx="18" cy="24" r="8" stroke="currentColor" strokeWidth="2" />
      <path d="M18 16v8h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <rect x="28" y="13" width="10" height="22" rx="4" stroke="currentColor" strokeWidth="2" />
    </>
  ),
  'pdf-to-word': (
    <>
      <rect x="9" y="12" width="14" height="24" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M28 16h11M28 24h9M28 32h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="m27 19 2.5 10 2.5-6 2.5 6 2.5-10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'pdf-to-powerpoint': (
    <>
      <rect x="10" y="12" width="14" height="24" rx="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="33" cy="24" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M33 17v7h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'protect-pdf': (
    <>
      <rect x="12" y="20" width="24" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M18 20v-4a6 6 0 1 1 12 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'unlock-pdf': (
    <>
      <rect x="12" y="20" width="24" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M18 20v-4a6 6 0 0 1 11.4-2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M28 18h6v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'flatten-pdf': (
    <>
      <rect x="10" y="10" width="28" height="28" rx="8" stroke="currentColor" strokeWidth="2" />
      <path d="M16 19h16M16 24h16M16 29h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'repair-pdf': (
    <>
      <path d="M18 14h12l4 4v16a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4Z" stroke="currentColor" strokeWidth="2" />
      <path d="m21 28 3-3 3 3 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'add-watermark': (
    <>
      <rect x="10" y="11" width="28" height="26" rx="7" stroke="currentColor" strokeWidth="2" />
      <path d="M16 25h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 18h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
      <path d="M18 31h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
    </>
  ),
  'add-page-numbers': (
    <>
      <rect x="11" y="10" width="26" height="28" rx="7" stroke="currentColor" strokeWidth="2" />
      <path d="M21 30h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 18h8v8h-8z" stroke="currentColor" strokeWidth="2" />
    </>
  ),
  'e-sign-pdf': (
    <>
      <path d="M10 31c3-5 6-8 8-8 3 0 2 7 5 7 2 0 3-3 5-5 2-2 4-2 10-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 17h22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
    </>
  ),
  'edit-pdf': (
    <>
      <path d="M14 34h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="m18 28 13-13 4 4-13 13-6 2 2-6Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
}

function ToolCard({ tool }) {
  const navigate = useNavigate()
  const cardRef = useRef(null)

  const handleNavigate = () => {
    gsap.to(cardRef.current, {
      scale: 0.97,
      opacity: 0.65,
      duration: 0.25,
      ease: 'power2.out',
      onComplete: () => navigate(`/tool/${tool.slug}`),
    })
  }

  const handleMove = (event) => {
    const bounds = cardRef.current.getBoundingClientRect()
    const x = event.clientX - bounds.left - bounds.width / 2
    const y = event.clientY - bounds.top - bounds.height / 2
    gsap.to(cardRef.current, {
      x: x * 0.04,
      y: y * 0.05,
      scale: 1.02,
      duration: 0.45,
      ease: 'power3.out',
    })
  }

  return (
    <button
      ref={cardRef}
      type="button"
      onMouseMove={handleMove}
      onMouseLeave={() =>
        gsap.to(cardRef.current, {
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.8,
          ease: 'elastic.out(1, 0.5)',
        })
      }
      onClick={handleNavigate}
      className="group relative flex h-full min-h-[320px] flex-col rounded-4xl border border-charcoal/8 bg-cream p-8 text-left shadow-[0_12px_30px_rgba(26,26,26,0.03)] transition-shadow duration-500 hover:shadow-float"
    >
      <span
        className="mb-5 h-2 w-2 rounded-full"
        style={{ backgroundColor: tool.color }}
      />
      <div className="mb-5">{<ToolIcon slug={tool.slug} />}</div>
      <div className="mt-auto">
        <h3 className="text-lg font-bold tracking-[-0.03em] text-charcoal">{tool.name}</h3>
        <p className="mt-3 max-w-[28ch] text-sm leading-6 tracking-[-0.02em] text-charcoal/60">
          {tool.description}
        </p>
      </div>
      <div className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/35 transition-transform duration-500 group-hover:translate-x-1">
        Open workspace
      </div>
    </button>
  )
}

export default ToolCard
