import { Link } from 'react-router-dom'
import { type SeasonStatus } from '../../shared/api/seasons'
import type { VoterStatus } from '../../shared/api/rosters'
import { errorMessage, useVerifyRosterVoter, type useTeamRoster } from './useTeamRoster'

function RosterVoterVerification({ teamId, playerId, name, status }: { teamId: number; playerId: number; name: string; status: VoterStatus }) {
  const verify = useVerifyRosterVoter(teamId, playerId)
  if (status.verified) return <span>Voter verified</span>
  if (!status.has_voter_id) return <span>Voter ID for {status.year} missing. <Link to="/players">Edit player</Link></span>
  return <span>
    <button type="button" disabled={verify.isPending} onClick={() => {
      if (window.confirm(`Confirm that you checked ${name}'s saved voter ID for ${status.year}?`)) verify.mutate()
    }}>Verify voter ID</button>
    {verify.isError ? <span role="alert">{errorMessage(verify.error)}</span> : null}
  </span>
}

function RosterEntries({ model, teamId, teamArchived, seasonStatus, isAdmin }: {
  model: ReturnType<typeof useTeamRoster>; teamId: number; teamArchived: boolean; seasonStatus: SeasonStatus
  isAdmin: boolean
}) {
  const { rosterQuery, editingJersey, setEditingJersey, canEdit, updateMutation, removeMutation } = model
  return (
    <>
      {rosterQuery.data?.length ? (
        <ul className="roster-entries">
          {rosterQuery.data.map((entry) => (
            <li key={entry.id} className="roster-entry">
              <div className="roster-entry__player">
                <strong>{entry.player.first_name} {entry.player.middle_name ?? ''} {entry.player.last_name}</strong>
                {entry.player.is_archived ? <span className="status-badge status-badge--muted">Archived profile</span> : null}
              </div>
              <div className="roster-entry__actions">
                {editingJersey?.rosterId === entry.id ? (
                  <>
                    <input aria-label="Jersey number" maxLength={10} value={editingJersey.value} onChange={(event) => setEditingJersey({ ...editingJersey, value: event.target.value })} />
                    <button type="button" disabled={updateMutation.isPending} onClick={() => updateMutation.mutate({ rosterId: entry.id, jersey: editingJersey.value })}>Save</button>
                    <button type="button" onClick={() => setEditingJersey(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <span className="roster-entry__jersey">Jersey #{entry.jersey_number}</span>
                    {isAdmin && entry.voter_status && !teamArchived && !entry.player.is_archived && (seasonStatus === 'REGISTRATION' || seasonStatus === 'ONGOING') ? (
                      <RosterVoterVerification teamId={teamId} playerId={entry.player.id} name={`${entry.player.first_name} ${entry.player.last_name}`} status={entry.voter_status} />
                    ) : null}
                    {canEdit ? <button type="button" onClick={() => setEditingJersey({ rosterId: entry.id, value: entry.jersey_number })}>Edit number</button> : null}
                    {canEdit ? <button type="button" disabled={removeMutation.isPending} onClick={() => {
                      if (window.confirm(`Remove ${entry.player.first_name} ${entry.player.last_name} from this roster? Their player profile will remain.`)) removeMutation.mutate(entry.id)
                    }}>Remove</button> : null}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}

export default RosterEntries
