import { Link } from 'react-router-dom'
import { errorMessage, type useTeamRoster } from './useTeamRoster'

function RosterAddForm({ model }: { model: ReturnType<typeof useTeamRoster> }) {
  const { setPlayerId, jerseyNumber, setJerseyNumber, voterVerified, setVoterVerified, setError, playersQuery, selectedPlayerId, voterStatus, addMutation } = model
  return (
    <form onSubmit={(event) => { event.preventDefault(); setError(''); addMutation.mutate() }} className="roster-add-form">
          <label style={{ display: 'grid', gap: '0.25rem' }}>Player
            <select required value={selectedPlayerId} disabled={playersQuery.isFetching || playersQuery.isError} onChange={(event) => { setPlayerId(event.target.value); setVoterVerified(false) }}>
              <option value="">Select player</option>
              {!playersQuery.isFetching && !playersQuery.isError
                ? playersQuery.data?.map((player) => <option key={player.id} value={player.id}>{player.first_name} {player.last_name}</option>)
                : null}
            </select>
          </label>
          <label style={{ display: 'grid', gap: '0.25rem' }}>Jersey number
            <input required maxLength={10} value={jerseyNumber} onChange={(event) => setJerseyNumber(event.target.value)} />
          </label>
          {selectedPlayerId && voterStatus.isFetching ? <p>Loading voter eligibility...</p> : null}
          {selectedPlayerId && voterStatus.isError ? <p role="alert">{errorMessage(voterStatus.error)}</p> : null}
          {voterStatus.data?.required ? voterStatus.data.has_voter_id ? voterStatus.data.verified
            ? <p>Voter eligibility already verified for this season.</p>
            : <><p>Review the saved voter ID on the <Link to="/players">Players page</Link>.</p><label><input type="checkbox" checked={voterVerified} onChange={(event) => setVoterVerified(event.target.checked)} /> I checked this player's saved voter ID for {voterStatus.data.year}</label></>
            : <p role="alert">Add the player's voter ID for {voterStatus.data.year} on the <Link to="/players">Players page</Link> before adding them.</p> : null}
          <button type="submit" disabled={addMutation.isPending || playersQuery.isFetching || playersQuery.isError || !selectedPlayerId || voterStatus.isFetching || voterStatus.isError || !voterStatus.data || (voterStatus.data.required && (!voterStatus.data.has_voter_id || (!voterStatus.data.verified && !voterVerified)))}>
            {addMutation.isPending ? 'Adding...' : 'Add player'}
          </button>
          {playersQuery.isFetching ? <p>Loading available players...</p> : null}
          {playersQuery.isError ? <p role="alert">{errorMessage(playersQuery.error)}</p> : null}
          {!playersQuery.isFetching && !playersQuery.isError && playersQuery.data?.length === 0 ? (
            <p>No available players for this sport and season. <Link to="/players">Create player profiles</Link>.</p>
          ) : null}
        </form>
  )
}

export default RosterAddForm
