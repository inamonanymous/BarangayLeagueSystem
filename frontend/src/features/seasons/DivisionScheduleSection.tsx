import { type Standing } from '../../shared/api/games'
import { type SeasonStatus } from '../../shared/api/seasons'
import TableFilters, { matchesTableFilters, type TableFilterColumn } from '../../shared/components/TableFilters'
import { scheduleErrorMessage, useDivisionSchedule } from './useDivisionSchedule'
import GameScheduleForm from './GameScheduleForm'
import GameScheduleList from './GameScheduleList'

interface Props {
  seasonId: number
  sportId: number
  divisionAssignmentId: number
  seasonStatus: SeasonStatus
  isAdmin: boolean
  mode: 'schedule' | 'results' | 'standings'
}

function DivisionScheduleSection({ seasonId, sportId, divisionAssignmentId, seasonStatus, isAdmin, mode }: Props) {
  const model = useDivisionSchedule(divisionAssignmentId, mode)
  const { standingsFilters, setStandingsFilters, games, teams, standings, create, reschedule } = model

  const activeTeams = teams.data?.filter((team) => !team.is_archived) ?? []
  const standingColumns: TableFilterColumn<Standing>[] = [
    { id: 'rank', label: 'Rank', value: (standing) => String(standing.rank) },
    { id: 'team', label: 'Team', value: (standing) => `${standing.team_name}${standing.is_archived ? ' (archived)' : ''}` },
    { id: 'wins', label: 'Wins', value: (standing) => String(standing.wins) },
    { id: 'losses', label: 'Losses', value: (standing) => String(standing.losses) },
  ]
  const visibleStandings = standings.data?.filter((standing) => matchesTableFilters(standing, standingColumns, standingsFilters)) ?? []

  return (
    <section className="division-schedule">
      {mode !== 'standings' ? <>
      <h3>{mode === 'schedule' ? 'Game schedule' : 'Game results'}</h3>
      {mode === 'schedule' ? <p className="muted-help">Times are local. Games cannot overlap for either team or the same venue.</p> : null}
      {mode === 'schedule' && isAdmin && seasonStatus === 'ONGOING' ? (
        <p className="muted-help">Reschedule before the game starts; the new start must also be in the future.</p>
      ) : null}
      {games.isPending || teams.isPending ? <p>Loading schedule...</p> : null}
      {games.isError ? <p role="alert">{scheduleErrorMessage(games.error)}</p> : null}
      {teams.isError ? <p role="alert">{scheduleErrorMessage(teams.error)}</p> : null}
      {games.data?.length === 0 ? <p>No games scheduled yet.</p> : null}
      <GameScheduleList model={model} seasonId={seasonId} sportId={sportId} divisionAssignmentId={divisionAssignmentId} seasonStatus={seasonStatus} isAdmin={isAdmin} mode={mode} />
      </> : null}
      {mode === 'standings' ? <>
      <h3>Standings</h3>
      <p className="muted-help">Finalized games only. Equal wins are ranked by head-to-head win percentage among tied teams; teams with no head-to-head games rank last in the tie.</p>
      {standings.isPending ? <p>Loading standings...</p> : null}
      {standings.isError ? <p role="alert">{scheduleErrorMessage(standings.error)}</p> : null}
      {standings.data?.length ? (
        <>
        <TableFilters name="standings" columns={standingColumns} filters={standingsFilters} onChange={setStandingsFilters}
          visibleCount={visibleStandings.length} totalCount={standings.data.length} />
        <div className="table-scroll">
        <table>
          <thead><tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Wins</th><th scope="col">Losses</th></tr></thead>
          <tbody>{visibleStandings.map((standing) => (
            <tr key={standing.team_id}><td>{standing.rank}</td><td>{standing.team_name}{standing.is_archived ? ' (archived)' : ''}</td><td>{standing.wins}</td><td>{standing.losses}</td></tr>
          ))}</tbody>
        </table>
        </div>
        </>
      ) : standings.data ? <p>No teams in this division yet.</p> : null}
      </> : null}
      {mode === 'schedule' && reschedule.isSuccess ? <p role="status">Game rescheduled.</p> : null}
      {mode === 'schedule' && isAdmin && seasonStatus !== 'ONGOING' ? <p className="muted-help">Scheduling is available when the season is Ongoing.</p> : null}
      {mode === 'schedule' && isAdmin && seasonStatus === 'ONGOING' && !teams.isError ? (
        <>
          {activeTeams.length < 2 && !teams.isPending ? <p>At least two active teams are needed to schedule a game.</p> : null}
          <GameScheduleForm model={model} />
          {create.isError ? <p role="alert">{scheduleErrorMessage(create.error)}</p> : null}
          {create.isSuccess ? <p role="status">Game scheduled.</p> : null}
        </>
      ) : null}
    </section>
  )
}

export default DivisionScheduleSection
