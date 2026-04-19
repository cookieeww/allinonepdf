import { useEffect, useState } from 'react'
import gsap from 'gsap'

const telemetryLines = [
  'Initializing document parser...',
  'Extracting page objects...',
  'Analyzing content streams...',
  'Optimizing render pipeline...',
  'Finalizing output buffer...',
]

function useTypewriter(lines) {
  const [currentLineIndex, setCurrentLineIndex] = useState(0)
  const [typedText, setTypedText] = useState('')
  const [completedLines, setCompletedLines] = useState([])

  useEffect(() => {
    const currentLine = lines[currentLineIndex]
    let timeoutId

    if (typedText.length < currentLine.length) {
      timeoutId = window.setTimeout(() => {
        setTypedText(currentLine.slice(0, typedText.length + 1))
      }, 42)
    } else {
      timeoutId = window.setTimeout(() => {
        setCompletedLines((previous) => [...previous.slice(-3), currentLine])
        setTypedText('')
        setCurrentLineIndex((previous) => (previous + 1) % lines.length)
      }, 700)
    }

    return () => window.clearTimeout(timeoutId)
  }, [currentLineIndex, lines, typedText])

  return { typedText, completedLines }
}

function ProcessingOverlay() {
  const { typedText, completedLines } = useTypewriter(telemetryLines)

  useEffect(() => {
    const progressBar = document.querySelector('[data-progress-bar]')
    if (!progressBar) {
      return undefined
    }

    const tween = gsap.fromTo(
      progressBar,
      { scaleX: 0, transformOrigin: 'left center' },
      {
        scaleX: 1,
        duration: 3,
        ease: 'none',
        repeat: -1,
      },
    )

    return () => tween.kill()
  }, [])

  return (
    <div className="absolute inset-0 z-30 rounded-5xl bg-cream/85 backdrop-blur-md">
      <div className="flex h-full items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-2xl rounded-5xl border border-charcoal/10 bg-cream px-6 py-8 shadow-soft md:px-10">
          <div className="space-y-2 font-mono text-xs text-charcoal/40">
            {completedLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p className="text-clay">
              {typedText}
              <span className="animate-pulse">|</span>
            </p>
          </div>
          <div className="mt-8 h-[3px] overflow-hidden rounded-full bg-charcoal/10">
            <div data-progress-bar className="h-full rounded-full bg-moss" />
          </div>
          <p className="mt-5 font-mono text-xs text-charcoal/60">
            document.pdf {'  —  '} 2.4 MB {'  —  '} 12 pages {'  —  '} processing...
          </p>
        </div>
      </div>
    </div>
  )
}

export default ProcessingOverlay
