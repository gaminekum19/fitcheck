import { useReducedMotion } from 'framer-motion'
import { useId } from 'react'
import { MEDIA } from '@/lib/media'
import { cn } from '@/lib/cn'

/**
 * Fabric Flow: red silk that slowly ripples and drifts.
 * The ripple is a live SVG displacement over the silk texture, so no video file is needed.
 * Pass `video` (a muted MP4 in /public) to use real footage instead.
 */
export function FabricFlow({ className, video, strength = 38, sheen = true }: { className?: string; video?: string; strength?: number; sheen?: boolean }) {
  const reduce = useReducedMotion()
  const id = `silk-${useId().replace(/[^a-z0-9]/gi, '')}`
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      <svg className="absolute size-0" focusable="false">
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.011" numOctaves="2" seed="7" result="noise">
            {!reduce && (
              <animate attributeName="baseFrequency" dur="16s" values="0.004 0.011;0.007 0.016;0.004 0.011" repeatCount="indefinite" />
            )}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={strength} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      {video ? (
        <video className="absolute inset-0 size-full object-cover" src={video} autoPlay={!reduce} muted loop playsInline poster={MEDIA.silkTexture.src} />
      ) : (
        <img
          src={MEDIA.silkTexture.src}
          alt=""
          className="absolute inset-0 size-full scale-125 object-cover animate-drift will-change-transform"
          style={{ filter: `url(#${id}) saturate(1.2) contrast(1.05)` }}
        />
      )}
      {sheen && (
        <div className="absolute -inset-y-1/4 left-0 w-2/3 animate-sweep bg-[linear-gradient(100deg,transparent_20%,rgba(255,170,110,0.22)_45%,rgba(255,220,180,0.32)_50%,rgba(255,170,110,0.22)_55%,transparent_80%)] mix-blend-screen [animation-duration:9s]" />
      )}
    </div>
  )
}
