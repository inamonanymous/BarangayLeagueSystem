import type { useDivisionSchedule } from './useDivisionSchedule'

function GameScheduleForm({ model }: { model: ReturnType<typeof useDivisionSchedule> }) {
  const { home, setHome, away, setAway, venue, setVenue, startsAt, setStartsAt, endsAt, setEndsAt, teams, create } = model
  const activeTeams = teams.data?.filter((team) => !team.is_archived) ?? []
  return (
    <form className="schedule-form" onSubmit={(event) => { event.preventDefault(); create.mutate() }}>
            <label>Home team
              <select required value={home} onChange={(event) => {
                setHome(event.target.value)
                if (event.target.value === away) setAway('')
              }}>
                <option value="">Select team</option>
                {activeTeams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </label>
            <label>Away team
              <select required value={away} onChange={(event) => setAway(event.target.value)}>
                <option value="">Select team</option>
                {activeTeams.filter((team) => String(team.id) !== home).map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </label>
            <label>Venue
              <input required maxLength={150} value={venue} onChange={(event) => setVenue(event.target.value)} />
            </label>
            <label>Start
              <input required type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
            </label>
            <label>End
              <input required type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
            </label>
            <button type="submit" disabled={create.isPending || activeTeams.length < 2}>
              {create.isPending ? 'Scheduling...' : 'Schedule game'}
            </button>
          </form>
  )
}

export default GameScheduleForm
