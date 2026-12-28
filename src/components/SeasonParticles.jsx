import SeasonCanvas from './SeasonCanvas'

export const seasonNames = ['winter', 'spring', 'summer', 'autumn']

// Canvas overlay for every season. Snow, petals, fireflies, and leaves all
// drift aside when the pointer moves through them.
export default function SeasonParticles({ season }) {
  if (!seasonNames.includes(season)) return null
  return <SeasonCanvas season={season} />
}
