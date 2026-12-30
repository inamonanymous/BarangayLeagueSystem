import { Link } from 'react-router-dom'
import { type SeasonStatus } from '../../shared/api/seasons'
import SelectionTabs, { selectedTabId } from '../../shared/components/SelectionTabs'
import TeamRosterSection from './TeamRosterSection'
import TeamRegistrationForm from './TeamRegistrationForm'
import { getErrorMessage, useSeasonTeams } from './useSeasonTeams'

interface SeasonTeamsSectionProps {
  divisionAssignmentId: number
  minimumRosterSize: number
  seasonStatus: SeasonStatus
  registrationStartDate: string | null
  registrationEndDate: string | null
  isAdmin: boolean
  isActive: boolean
}

function todayLocal(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function SeasonTeamsSection({
  divisionAssignmentId,
  minimumRosterSize,
  seasonStatus,
  registrationStartDate,
  registrationEndDate,
  isAdmin,
  isActive,
}: SeasonTeamsSectionProps) {
  const model = useSeasonTeams(divisionAssignmentId, isActive)
  const { editingTeam, setEditingTeam, selectedTeamId, setSelectedTeamId, error, setError, isRegisterFormOpen, setIsRegisterFormOpen, teamsQuery, registerMutation, updateTeamMutation, archiveTeamMutation } = model

  const today = todayLocal()
  const hasRegistrationWindow = registrationStartDate !== null && registrationEndDate !== null
  const dateWindowOpen = !hasRegistrationWindow
    || (today >= registrationStartDate && today <= registrationEndDate)
  const canRegister = isAdmin && seasonStatus === 'REGISTRATION' && dateWindowOpen
  const canArchive = isAdmin && seasonStatus === 'REGISTRATION'
  const activeTeamId = selectedTabId(
    teamsQuery.data?.map((team) => team.id) ?? [],
    selectedTeamId ?? teamsQuery.data?.find((team) => !team.is_archived)?.id ?? null,
  )

  return (
    <section style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
      <h5 style={{ margin: '0 0 0.5rem' }}>
        Teams{teamsQuery.data
          ? ` (${teamsQuery.data.filter((team) => !team.is_archived).length} active)`
          : ''}
      </h5>
      <p style={{ margin: '0 0 0.5rem', color: '#64748b' }}>
        Register each team in this division, then add its players in the roster section.
      </p>
      {teamsQuery.isPending ? <p>Loading teams...</p> : null}
      {teamsQuery.isError ? <p role="alert">{getErrorMessage(teamsQuery.error)}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {isAdmin ? (
        <div style={{ margin: '0.75rem 0' }}>
          <button
            type="button"
            disabled={!canRegister}
            onClick={() => {
              setError('')
              registerMutation.reset()
              setIsRegisterFormOpen(true)
            }}
          >
            Add team
          </button>
          {!canRegister ? (
            <p role="status" style={{ color: '#64748b', margin: '0.4rem 0 0' }}>
              {seasonStatus !== 'REGISTRATION' ? (
                <>Move the season to Registration first. <Link to="/seasons">Go to Seasons</Link>.</>
              ) : hasRegistrationWindow ? (
                today < registrationStartDate
                  ? `Registration opens on ${registrationStartDate}.`
                  : `Registration closed on ${registrationEndDate}.`
              ) : (
                'Team registration is currently unavailable.'
              )}
            </p>
          ) : null}
        </div>
      ) : (
        <p role="status" style={{ color: '#64748b' }}>Only an Administrator can add teams.</p>
      )}
      {registerMutation.isSuccess ? <p role="status">Team added.</p> : null}
      {canRegister && isRegisterFormOpen ? (
        <TeamRegistrationForm model={model} />
      ) : null}
      {teamsQuery.data?.length === 0 ? <p>No teams registered in this division yet.</p> : null}
      {teamsQuery.data?.length ? (
        <SelectionTabs
          label="Teams"
          selectedId={activeTeamId ?? null}
          onSelect={setSelectedTeamId}
          items={teamsQuery.data.map((team) => ({
            id: team.id,
            label: `${team.name}${team.is_archived ? ' (archived)' : ''}`,
            content: (
              <article className="season-team-card">
                {editingTeam?.id === team.id ? (
                  <div className="season-team-edit-form">
                    <input aria-label="Team name" value={editingTeam.name} onChange={(event) => setEditingTeam({ ...editingTeam, name: event.target.value })} />
                    <input aria-label="Barangay" value={editingTeam.barangay} onChange={(event) => setEditingTeam({ ...editingTeam, barangay: event.target.value })} />
                    <input aria-label="Coach" value={editingTeam.coach_name ?? ''} onChange={(event) => setEditingTeam({ ...editingTeam, coach_name: event.target.value || null })} />
                    <input aria-label="Manager" value={editingTeam.manager_name ?? ''} onChange={(event) => setEditingTeam({ ...editingTeam, manager_name: event.target.value || null })} />
                    <input aria-label="Team color" value={editingTeam.team_color ?? ''} onChange={(event) => setEditingTeam({ ...editingTeam, team_color: event.target.value || null })} />
                    <button type="button" disabled={updateTeamMutation.isPending} onClick={() => updateTeamMutation.mutate(editingTeam)}>Save team</button>
                    <button type="button" onClick={() => setEditingTeam(null)}>Cancel</button>
                  </div>
                ) : (
                  <div className="season-team-card__header">
                    <div>
                      <h4 className="season-team-card__name">
                        {team.name}
                        {team.is_archived ? <span className="status-badge status-badge--muted">Archived</span> : null}
                      </h4>
                      <div className="season-team-card__details">
                        <span>Barangay: {team.barangay}</span>
                        {team.coach_name ? <span>Coach: {team.coach_name}</span> : null}
                        {team.manager_name ? <span>Manager: {team.manager_name}</span> : null}
                        {team.team_color ? <span>Team color: {team.team_color}</span> : null}
                      </div>
                    </div>
                    {isAdmin ? (
                      <span className="season-team-card__actions">
                        {!team.is_archived && canRegister ? <button type="button" onClick={() => setEditingTeam(team)}>Edit</button> : null}
                        <button
                          type="button"
                          disabled={archiveTeamMutation.isPending || (team.is_archived ? !canRegister : !canArchive)}
                          onClick={() => archiveTeamMutation.mutate({ teamId: team.id, archived: !team.is_archived })}
                        >
                          {team.is_archived ? 'Restore' : 'Archive'}
                        </button>
                      </span>
                    ) : null}
                  </div>
                )}
                {isAdmin && (team.is_archived ? !canRegister : !canArchive) ? (
                  <p className="muted-help">
                    {team.is_archived
                      ? 'Restore is available during the season registration window.'
                      : 'Archive is available while the season is in Registration.'}
                  </p>
                ) : null}
                <TeamRosterSection
                  teamId={team.id}
                  divisionAssignmentId={divisionAssignmentId}
                  teamArchived={team.is_archived}
                  minimumRosterSize={minimumRosterSize}
                  seasonStatus={seasonStatus}
                  registrationStartDate={registrationStartDate}
                  registrationEndDate={registrationEndDate}
                  isAdmin={isAdmin}
                  isActive={isActive && team.id === activeTeamId}
                />
              </article>
            ),
          }))}
        />
      ) : null}
    </section>
  )
}

export default SeasonTeamsSection
