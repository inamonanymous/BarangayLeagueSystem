import { Link } from 'react-router-dom'
import { type SeasonStatus } from '../../shared/api/seasons'
import { scheduleErrorMessage, type useDivisionSchedule } from './useDivisionSchedule'

function GameScheduleList({ model, seasonId, sportId, divisionAssignmentId, seasonStatus, isAdmin, mode }: {
  model: ReturnType<typeof useDivisionSchedule>; seasonId: number; sportId: number; divisionAssignmentId: number
  seasonStatus: SeasonStatus; isAdmin: boolean; mode: 'schedule' | 'results' | 'standings'
}) {
  const { games, teams, editingGame, setEditingGame, reschedule } = model
  function teamName(id: number): string {
    const team = teams.data?.find((item) => item.id === id)
    return team ? `${team.name}${team.is_archived ? ' (archived)' : ''}` : `Team #${id}`
  }

  return (
    <>
      {games.data?.length ? (
        <ul className="schedule-list">
          {games.data.map((game) => (
            <li key={game.id} className="schedule-entry">
              <strong>{teamName(game.home_team_id)} (Home) vs {teamName(game.away_team_id)} (Away)</strong>
              <span>{new Date(game.starts_at).toLocaleString()} - {new Date(game.ends_at).toLocaleString()}</span>
              <span>Venue: {game.venue}</span>
              <span>Result: {game.result_status}{game.home_score !== null && game.away_score !== null
                ? ` · Home: ${game.home_score} – Away: ${game.away_score}` : ' · No scores entered'}</span>
              <Link to={`/seasons/${seasonId}/divisions/${divisionAssignmentId}/games/${game.id}?sport=${sportId}&from=${mode}`}>
                View game details
              </Link>
              {mode === 'schedule' && editingGame?.id === game.id && isAdmin && seasonStatus === 'ONGOING' ? (
                <form className="schedule-form" onSubmit={(event) => {
                  event.preventDefault()
                  reschedule.mutate(editingGame)
                }}>
                  <label>Venue
                    <input required maxLength={150} value={editingGame.venue} onChange={(event) => setEditingGame({ ...editingGame, venue: event.target.value })} />
                  </label>
                  <label>Start
                    <input required type="datetime-local" step="1" value={editingGame.starts_at} onChange={(event) => setEditingGame({ ...editingGame, starts_at: event.target.value })} />
                  </label>
                  <label>End
                    <input required type="datetime-local" step="1" value={editingGame.ends_at} onChange={(event) => setEditingGame({ ...editingGame, ends_at: event.target.value })} />
                  </label>
                  <button type="submit" disabled={reschedule.isPending}>
                    {reschedule.isPending ? 'Saving...' : 'Save schedule'}
                  </button>
                  <button type="button" disabled={reschedule.isPending} onClick={() => { setEditingGame(null); reschedule.reset() }}>Cancel</button>
                  {reschedule.isError ? <p role="alert">{scheduleErrorMessage(reschedule.error)}</p> : null}
                </form>
              ) : mode === 'schedule' && isAdmin && seasonStatus === 'ONGOING' ? (
                <button type="button" disabled={reschedule.isPending} onClick={() => { reschedule.reset(); setEditingGame({ ...game }) }}>
                  Reschedule
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}

export default GameScheduleList
