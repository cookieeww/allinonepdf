import { useEffect, useRef } from 'react'
import gsap from 'gsap'

export function useMagneticEffect(maxOffset = 8, scale = 1.04) {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current

    if (!element) {
      return undefined
    }

    const xTo = gsap.quickTo(element, 'x', { duration: 0.35, ease: 'power3.out' })
    const yTo = gsap.quickTo(element, 'y', { duration: 0.35, ease: 'power3.out' })

    const handleMove = (event) => {
      const bounds = element.getBoundingClientRect()
      const deltaX = event.clientX - (bounds.left + bounds.width / 2)
      const deltaY = event.clientY - (bounds.top + bounds.height / 2)
      const clampedX = gsap.utils.clamp(-maxOffset, maxOffset, deltaX * 0.12)
      const clampedY = gsap.utils.clamp(-maxOffset, maxOffset, deltaY * 0.12)

      xTo(clampedX)
      yTo(clampedY)
      gsap.to(element, { scale, duration: 0.3, ease: 'power3.out' })
    }

    const handleLeave = () => {
      gsap.to(element, {
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.8,
        ease: 'elastic.out(1, 0.45)',
      })
    }

    element.addEventListener('pointermove', handleMove)
    element.addEventListener('pointerleave', handleLeave)

    return () => {
      element.removeEventListener('pointermove', handleMove)
      element.removeEventListener('pointerleave', handleLeave)
    }
  }, [maxOffset, scale])

  return ref
}
