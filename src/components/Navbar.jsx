import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Menu, X } from 'lucide-react'
import { useAppContext } from '../context/AppContext'

gsap.registerPlugin(ScrollTrigger)

const links = [
  { label: 'Tools', to: '/?section=tools' },
  { label: 'How It Works', to: '/?section=how-it-works' },
  { label: 'About', to: '/?section=about' },
]

function Navbar() {
  const { isProcessing } = useAppContext()
  const location = useLocation()
  const navRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const context = gsap.context(() => {
      gsap.fromTo(
        navRef.current,
        { y: -32, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: 'power3.out', delay: 0.15 },
      )

      ScrollTrigger.create({
        start: 80,
        end: 99999,
        onUpdate: ({ scroll }) => {
          setIsScrolled(scroll > 80)
          gsap.to(navRef.current, {
            backgroundColor: scroll > 80 ? 'rgba(242,240,233,0.92)' : 'rgba(242,240,233,0)',
            borderColor: scroll > 80 ? 'rgba(26,26,26,0.08)' : 'rgba(26,26,26,0)',
            backdropFilter: scroll > 80 ? 'blur(20px)' : 'blur(0px)',
            duration: 0.45,
            ease: 'power2.out',
          })
        },
      })
    })

    return () => context.revert()
  }, [location.pathname])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.hash])

  return (
    <header className="pointer-events-none fixed inset-x-0 top-6 z-[1000] flex justify-center px-4">
      <div
        ref={navRef}
        className={`pointer-events-auto w-full max-w-6xl rounded-full border border-transparent px-4 py-3 md:px-6 ${
          isScrolled ? 'shadow-soft' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="text-sm font-semibold tracking-[-0.04em] text-charcoal md:text-base"
          >
            AllInOnePDF
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {links.map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className="text-sm text-charcoal/70 transition-colors duration-300 hover:text-charcoal"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 rounded-full bg-charcoal/[0.04] px-3 py-2 md:flex">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isProcessing ? 'bg-orange-400' : 'bg-emerald-500'
              } ${isProcessing ? 'animate-pulse' : 'animate-pulse'}`}
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal/70">
              {isProcessing ? 'Processing...' : 'System Operational'}
            </span>
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-charcoal/10 bg-cream/80 text-charcoal md:hidden"
            onClick={() => setMenuOpen((current) => !current)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {menuOpen && (
          <div className="mt-3 rounded-[2rem] border border-charcoal/10 bg-cream/95 p-4 shadow-soft md:hidden">
            <div className="flex flex-col gap-3">
              {links.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="rounded-2xl px-3 py-2 text-sm text-charcoal/70 transition-colors duration-300 hover:bg-charcoal/[0.04] hover:text-charcoal"
                >
                  {link.label}
                </Link>
              ))}
              <div className="mt-1 flex items-center gap-2 rounded-2xl bg-charcoal/[0.04] px-3 py-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isProcessing ? 'bg-orange-400' : 'bg-emerald-500'
                  } animate-pulse`}
                />
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-charcoal/70">
                  {isProcessing ? 'Processing...' : 'System Operational'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export default Navbar
