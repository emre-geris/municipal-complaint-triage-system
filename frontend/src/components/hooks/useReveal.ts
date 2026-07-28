import { useEffect, useRef } from 'react'

/**
 * One-shot scroll reveal: adds the global `.in` class to a `.reveal` element
 * the first time it scrolls into view. Pairs with the .reveal / .reveal.in
 * rules in styles/base.css, which already collapse to a no-op under
 * prefers-reduced-motion. Elements already on screen at mount reveal
 * immediately (IntersectionObserver fires its initial callback). Falls back
 * to showing content when the API is unavailable (SSR/older engines).
 */
export function useReveal<T extends HTMLElement = HTMLElement>(rootMargin = '0px 0px -8% 0px') {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('in')
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin, threshold: 0.08 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [rootMargin])
  return ref
}
