import { type SeasonStatus } from '../../shared/api/seasons'
import { errorMessage, useTeamRoster } from './useTeamRoster'
import RosterAddForm from './RosterAddForm'
import RosterEntries from './RosterEntries'

interface TeamRosterSectionProps {
  teamId: number
  divisionAssignmentId: number
  teamArchived: boolean
  minimumRosterSize: number
  seasonStatus: SeasonStatus
  registrationStartDate: string | null
  registrationEndDate: string | null
  isAdmin: boolean
  isActive: boolean
}

function TeamRosterSection({ teamId, divisionAssignmentId, teamArchived, minimumRosterSize, seasonStatus, registrationStartDate, registrationEndDate, isAdmin, isActive }: TeamRosterSectionProps) {
  const model = useTeamRoster({ teamId, divisionAssignmentId, teamArchived, seasonStatus, registrationStartDate, registrationEndDate, isAdmin, isActive })
  const { error, rosterQuery, canEdit, activeRosterCount } = model

  return (
    <section className="team-roster">
      <h5 className="team-roster__heading">Roster</h5>
      {teamArchived ? (
        <p role="status" className="roster-readiness roster-readiness--muted">Archived team; excluded from roster readiness.</p>
      ) : activeRosterCount !== undefined ? (
        <p
          role="status"
          className={`roster-readiness ${activeRosterCount >= minimumRosterSize ? 'roster-readiness--ready' : 'roster-readiness--incomplete'}`}
        >
          <strong>Roster readiness:</strong> {activeRosterCount}/{minimumRosterSize} active players — {activeRosterCount >= minimumRosterSize
            ? 'Ready'
            : `${minimumRosterSize - activeRosterCount} more needed`}
        </p>
      ) : null}
      {rosterQuery.isPending ? <p>Loading roster...</p> : null}
      {rosterQuery.isError ? <p role="alert">{errorMessage(rosterQuery.error)}</p> : null}
      {rosterQuery.data?.length === 0 ? <p>No players on this roster.</p> : null}
      <RosterEntries model={model} teamId={teamId} teamArchived={teamArchived} seasonStatus={seasonStatus} isAdmin={isAdmin} />
      {canEdit ? (
        <RosterAddForm model={model} />
      ) : isAdmin ? (
        <p style={{ color: '#64748b' }}>Roster changes are available only during the season registration period.</p>
      ) : null}
      {error ? <p role="alert" style={{ color: '#b91c1c' }}>{error}</p> : null}
    </section>
  )
}

export default TeamRosterSection
