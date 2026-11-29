'use client'

import type { CSSProperties } from 'react'

const planets = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
const planetColors = ['#c6c6c2', '#e7b873', '#38bdf8', '#ef754b', '#d4ad81', '#ddc18f', '#72d5dd', '#507eea']

export default function OrbitalHeroArt() {
  return (
    <div className="orbital-hero-stage" role="img" aria-label="Illustrative animated 3D solar system with eight planets orbiting a glowing sun in a star field">
      <div className="orbital-css-fallback" aria-hidden="true">
        <div className="orbital-css-stars" />
        <div className="orbital-css-system">
          <span className="solar-core" />
          {planets.map((planet, index) => <span key={planet} className={`orbit-plane orbit-plane-${planet.toLowerCase()}`} style={{ '--orbit-width': `${19 + index * 9.5}%`, '--orbit-height': `${15 + index * 7.5}%`, '--orbit-duration': `${19 + index * 5}s`, '--orbit-delay': `${-((19 + index * 5) * index / 8)}s`, '--planet-color': planetColors[index] } as CSSProperties}>
            <span className="orbit-spinner"><i className={`fallback-planet fallback-planet-${planet.toLowerCase()}`} /></span>
          </span>)}
        </div>
      </div>
      <span className="orbital-coordinate orbital-coordinate-left">ORBITAL FIELD · 3D</span>
      <span className="orbital-coordinate orbital-coordinate-right">8 PLANETS · NOT TO SCALE</span>
    </div>
  )
}
