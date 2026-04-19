import { useEffect, useMemo, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import gsap from 'gsap'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import ToolGrid from './components/ToolGrid'
import ToolWorkspace from './components/ToolWorkspace'
import OrganiseWorkspace from './components/OrganiseWorkspace'
import { AppProvider, useAppContext } from './context/AppContext'

const tools = [
  { name: 'Merge PDF', slug: 'merge-pdf', description: 'Combine multiple PDFs into one seamless document', color: '#2E4036' },
  { name: 'Split PDF', slug: 'split-pdf', description: 'Divide a PDF into separate files by page range', color: '#2E4036' },
  { name: 'Organise PDF', slug: 'organise-pdf', description: 'Reorder, delete, and extract pages visually', color: '#2E4036' },
  { name: 'Rotate PDF', slug: 'rotate-pdf', description: 'Rotate any page to the correct orientation', color: '#2E4036' },
  { name: 'Crop PDF', slug: 'crop-pdf', description: 'Trim page margins and resize dimensions', color: '#2E4036' },
  { name: 'Grayscale PDF', slug: 'grayscale-pdf', description: 'Convert color PDFs to black and white', color: '#2E4036' },
  { name: 'PDF to Image', slug: 'pdf-to-image', description: 'Export every page as high-quality JPG or PNG', color: '#CC5833' },
  { name: 'Image to PDF', slug: 'image-to-pdf', description: 'Pack multiple images into a single PDF', color: '#CC5833' },
  { name: 'Word to PDF', slug: 'word-to-pdf', description: 'Convert .docx files to PDF instantly', color: '#CC5833' },
  { name: 'Excel to PDF', slug: 'excel-to-pdf', description: 'Convert .xlsx spreadsheets to PDF', color: '#CC5833' },
  { name: 'PowerPoint to PDF', slug: 'powerpoint-to-pdf', description: 'Convert .pptx presentations to PDF', color: '#CC5833' },
  { name: 'PDF to Word', slug: 'pdf-to-word', description: 'Convert PDF back to an editable .docx', color: '#CC5833' },
  { name: 'PDF to PowerPoint', slug: 'pdf-to-powerpoint', description: 'Convert PDF slides to editable .pptx', color: '#CC5833' },
  { name: 'Protect PDF', slug: 'protect-pdf', description: 'Lock your PDF with a password', color: '#1A1A1A' },
  { name: 'Unlock PDF', slug: 'unlock-pdf', description: 'Remove password protection (if you know it)', color: '#1A1A1A' },
  { name: 'Flatten PDF', slug: 'flatten-pdf', description: 'Flatten form fields and annotations permanently', color: '#1A1A1A' },
  { name: 'Repair PDF', slug: 'repair-pdf', description: 'Attempt to recover and fix corrupted PDFs', color: '#1A1A1A' },
  { name: 'Add Watermark', slug: 'add-watermark', description: 'Stamp text or image watermarks on every page', color: '#8B7355' },
  { name: 'Add Page Numbers', slug: 'add-page-numbers', description: 'Insert clean page numbers in any position', color: '#8B7355' },
  { name: 'E-sign PDF', slug: 'e-sign-pdf', description: 'Draw, type, or upload your signature', color: '#8B7355' },
  { name: 'Edit PDF', slug: 'edit-pdf', description: 'Add text, shapes, and highlights to any page', color: '#8B7355' },
]

function LandingPage() {
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const section = searchParams.get('section')

    if (!section) {
      return
    }

    const target = document.getElementById(section)
    if (target) {
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 120)
    }
  }, [searchParams])

  return (
    <main>
      <Hero />
      <div className="h-24 bg-[linear-gradient(180deg,#1A1A1A_0%,#E9E4D8_100%)]" />
      <ToolGrid tools={tools} />
      <section
        id="how-it-works"
        className="scroll-mt-28 bg-cream px-4 pb-24 pt-20 md:px-8 md:pt-24"
      >
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
          {[
            ['Choose a tool', 'Every utility opens a complete, branded workspace built to feel real before logic arrives.'],
            ['Stage your file', 'Dropzones, metadata readouts, and processing states are all rendered with production-level polish.'],
            ['Review the flow', 'Animated cards, overlay telemetry, and tactile controls preview the product experience end to end.'],
          ].map(([title, body], index) => (
            <div key={title} className="rounded-5xl border border-charcoal/8 bg-charcoal/[0.02] p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-charcoal/40">0{index + 1}</p>
              <h3 className="mt-5 text-2xl font-semibold tracking-[-0.04em] text-charcoal">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-charcoal/60">{body}</p>
            </div>
          ))}
        </div>
      </section>
      <section
        id="about"
        className="scroll-mt-28 bg-cream px-4 pb-24 pt-20 md:px-8 md:pt-24"
      >
        <div className="mx-auto max-w-6xl rounded-[3rem] border border-charcoal/8 bg-moss p-10 text-cream md:p-14">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-cream/55">About the interface</p>
          <h2 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.05em] md:text-6xl">
            Built to make document work feel <span className="font-serif italic">elevated</span>
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-7 text-cream/75">
            AllInOnePDF blends editorial typography, tactile motion, and deployment-safe architecture
            into a UI-only shell that is ready for the next logic pass.
          </p>
        </div>
      </section>
    </main>
  )
}

function RoutedApp() {
  const location = useLocation()
  const { toggleProcessing } = useAppContext()
  const routeRef = useRef(null)

  useEffect(() => {
    gsap.fromTo(
      routeRef.current,
      { opacity: 0, scale: 0.98 },
      { opacity: 1, scale: 1, duration: 0.65, ease: 'power2.out' },
    )
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  const toolMap = useMemo(
    () => Object.fromEntries(tools.map((tool) => [tool.slug, tool])),
    [],
  )

  return (
    <div className="relative min-h-screen bg-cream text-charcoal">
      <Navbar />
      <div ref={routeRef}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/tool/organise-pdf" element={<OrganiseWorkspace />} />
          <Route
            path="/tool/:toolSlug"
            element={<GenericWorkspaceResolver toolMap={toolMap} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <button
        type="button"
        onClick={toggleProcessing}
        className="fixed bottom-4 right-4 z-50 rounded-full border border-charcoal/10 bg-cream/80 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/45 backdrop-blur-md"
      >
        Toggle overlay
      </button>

      <svg
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 9999,
          opacity: 0.05,
        }}
      >
        <filter id="noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noise)" />
      </svg>
    </div>
  )
}

function GenericWorkspaceResolver({ toolMap }) {
  const location = useLocation()
  const slug = location.pathname.split('/').at(-1)
  const tool = toolMap[slug]

  if (!tool) {
    return <Navigate to="/" replace />
  }

  return <ToolWorkspace tool={tool} />
}

function App() {
  return (
    <AppProvider>
      <RoutedApp />
    </AppProvider>
  )
}

export default App
