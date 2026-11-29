'use client'

import { useState, type CSSProperties } from 'react'

const planets = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
const planetColors = ['#c6c6c2', '#e7b873', '#38bdf8', '#ef754b', '#d4ad81', '#ddc18f', '#72d5dd', '#507eea']
const planetFacts: Record<string, string> = {
  Mercury: 'The smallest planet and closest to the Sun. Its heavily cratered surface experiences extreme temperature swings.',
  Venus: 'A rocky world wrapped in a dense carbon-dioxide atmosphere, with clouds of sulfuric acid and intense surface heat.',
  Earth: 'Our ocean-covered home, the only world currently known to support life. One natural satellite orbits Earth: the Moon.',
  Mars: 'A cold desert world with ancient river valleys, giant volcanoes, and two small moons: Phobos and Deimos.',
  Jupiter: 'The largest planet, a gas giant with powerful storms, faint rings, and a family of many moons.',
  Saturn: 'A gas giant famous for its broad rings, made mostly of countless pieces of water ice and rock.',
  Uranus: 'An ice giant that rotates on its side, giving it unusually extreme seasonal changes.',
  Neptune: 'A distant ice giant with supersonic winds and a deep blue atmosphere; Triton is its largest moon.',
}

export default function OrbitalHeroArt() {
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null)
  const activePlanet = selectedPlanet ?? 'Earth'

  return (
    <div className="orbital-hero-stage" role="group" aria-label="Interactive solar system explorer">
      <div className="orbital-css-fallback" aria-hidden="true">
        <div className="orbital-css-stars" />
        <div className="orbital-css-system">
          <span className="solar-core" />
          {planets.map((planet, index) => <span key={planet} className={`orbit-plane orbit-plane-${planet.toLowerCase()}`} style={{ '--orbit-width': `${19 + index * 9.5}%`, '--orbit-height': `${15 + index * 7.5}%`, '--orbit-duration': `${19 + index * 5}s`, '--orbit-delay': `${-((19 + index * 5) * index / 8)}s`, '--planet-color': planetColors[index] } as CSSProperties}>
            <span className="orbit-spinner"><span className={`fallback-planet fallback-planet-${planet.toLowerCase()}`} /></span>
          </span>)}
          <span className={`hero-planet hero-planet-${activePlanet.toLowerCase()}`} />
          <span className="hero-planet-ring hero-planet-ring-one" />
          <span className="hero-planet-ring hero-planet-ring-two" />
          <span className="hero-planet-lensing" />
        </div>
      </div>
      <div className="orbital-planet-picker" role="group" aria-label="Choose a planet to learn about it">
        {planets.map((planet) => <button key={planet} type="button" aria-pressed={selectedPlanet === planet} onClick={() => setSelectedPlanet(selectedPlanet === planet ? null : planet)}>{planet}</button>)}
      </div>
      {selectedPlanet && <aside className="orbital-planet-info" aria-live="polite">
        <div><span>PLANET PROFILE</span><button type="button" onClick={() => setSelectedPlanet(null)} aria-label="Close planet information">×</button></div>
        <h3>{selectedPlanet}</h3>
        <p>{planetFacts[selectedPlanet]}</p>
      </aside>}
      <span className="orbital-coordinate orbital-coordinate-left">ORBITAL FIELD · 3D</span>
      <span className="orbital-coordinate orbital-coordinate-right">8 PLANETS · NOT TO SCALE</span>
    </div>
  )
}
