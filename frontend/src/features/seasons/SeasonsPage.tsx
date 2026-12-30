import { useCurrentUser } from '../auth/useCurrentUser'
import SeasonForm from './SeasonForm'
import SeasonTable from './SeasonTable'
import { useSeasons } from './useSeasons'

function SeasonsPage() {
  const { data: currentUser } = useCurrentUser()
  const model = useSeasons()
  const isAdmin = currentUser?.role === 'Administrator'

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <section>
        <h2 style={{ margin: '0 0 0.35rem' }}>Seasons</h2>
        <p style={{ margin: 0, color: '#64748b' }}>Current and completed league seasons.</p>
      </section>
      {isAdmin ? <SeasonForm model={model} /> : null}
      <SeasonTable model={model} isAdmin={isAdmin} />
    </div>
  )
}

export default SeasonsPage
