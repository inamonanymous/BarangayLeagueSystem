import { useCurrentUser } from '../auth/useCurrentUser'
import PlayerForm from './PlayerForm'
import PlayerModal from './PlayerModal'
import PlayerTable from './PlayerTable'
import { usePlayers } from './usePlayers'

function PlayersPage() {
  const { data: currentUser, isPending: userPending } = useCurrentUser()
  const isAdmin = currentUser?.role === 'Administrator'
  const model = usePlayers(isAdmin)
  const { includeArchived, setIncludeArchived, error, selectedPlayer, setSelectedPlayer, playerModalMode, refreshPlayers } = model

  if (userPending) return <p>Loading account...</p>
  if (!isAdmin) return <p role="alert">Only Administrators can manage player records. <a href="/login">Sign in</a>.</p>

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header>
        <h2 style={{ margin: '0 0 0.3rem' }}>Players</h2>
        <p style={{ margin: 0, color: '#64748b' }}>Permanent player profiles. Archiving preserves their history.</p>
      </header>
      <PlayerForm model={model} />
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} />
        Show archived profiles
      </label>
      {error ? <p role="alert" style={{ color: '#b91c1c' }}>{error}</p> : null}
      <PlayerTable model={model} />
      {selectedPlayer ? (
        <PlayerModal
          key={`${selectedPlayer.id}-${playerModalMode}`}
          player={selectedPlayer}
          mode={playerModalMode}
          onClose={() => setSelectedPlayer(null)}
          refreshPlayers={refreshPlayers}
        />
      ) : null}
    </div>
  )
}

export default PlayersPage
