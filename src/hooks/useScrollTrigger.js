import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useScrollTrigger(effect, dependencies = []) {
  useEffect(() => {
    const context = gsap.context(() => {
      effect(ScrollTrigger)
    })

    return () => context.revert()
  }, dependencies)
}
