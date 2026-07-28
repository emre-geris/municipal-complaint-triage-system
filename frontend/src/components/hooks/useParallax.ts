import { useEffect, useRef } from 'react'

/**
 * Mouse-parallax: translates the referenced element by a fraction of the
 * cursor's offset from the viewport centre (prototype's data-parallax feel).
 * Shared by the landing skyline and the editorial report cover. Motion is a
 * pure transform, so `prefers-reduced-motion` viewers can disable it via CSS.
 */
export function useParallax<T extends HTMLElement = HTMLDivElement>(depth: number) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const cx = event.clientX / window.innerWidth - 0.5
      const cy = event.clientY / window.innerHeight - 0.5
      if (ref.current) {
        ref.current.style.transform = `translate(${(cx * depth).toFixed(1)}px,${(cy * depth).toFixed(1)}px)`
      }
    }
    document.addEventListener('mousemove', onMove, { passive: true })
    return () => document.removeEventListener('mousemove', onMove)
  }, [depth])
  return ref
}
