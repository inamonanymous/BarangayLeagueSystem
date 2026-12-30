import { type Player } from '../../shared/api/players'
import type { usePlayerStats } from './usePlayerStats'

function PlayerStatsInfo({ player, model }: { player: Player; model: ReturnType<typeof usePlayerStats> }) {
  const { selectedSeasonId, setSelectedSeasonId, selectedSeasonSportId, setSelectedSeasonSportId,
    seasonsQuery, seasonConfigQuery, playerStatsQuery } = model
  const gamesPlayed = playerStatsQuery.data?.games_played || 0
  return (
      <div className="player-stats__info">
        <div className="info-card">
          <h3>Player Info</h3>
          <p><strong>Birthdate:</strong> {player.birthdate || 'N/A'}</p>
          <p><strong>Gender:</strong> {player.gender || 'N/A'}</p>
          <p><strong>Address:</strong> {player.address || 'N/A'}</p>
          <p><strong>Status:</strong> {player.is_archived ? 'Archived' : 'Active'}</p>
        </div>

        <div className="info-card">
          <h3>Season Selection</h3>
          <div className="form-group">
            <label>
              Select Season:
              <select
                value={selectedSeasonId || ''}
                onChange={(e) => {
                  const id = parseInt(e.target.value, 10)
                  setSelectedSeasonId(id)
                  setSelectedSeasonSportId(null) // Reset sport selection
                }}
              >
                <option value="">-- Choose Season --</option>
                {seasonsQuery.data?.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.year})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {selectedSeasonId && (
            <div className="form-group">
              <label>
                Select Sport:
                <select
                  value={selectedSeasonSportId || ''}
                  onChange={(e) => setSelectedSeasonSportId(parseInt(e.target.value, 10))}
                >
                  <option value="">-- Choose Sport --</option>
                  {seasonConfigQuery.data?.sports.map(sport => (
                    <option key={sport.id} value={sport.id}>
                      {sport.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        {playerStatsQuery.data && (
          <div className="info-card">
            <h3>Season Overview</h3>
            <p><strong>Teams:</strong> {playerStatsQuery.data.teams.map(team => team.team_name).join(', ') || 'Not on roster'}</p>
            <p><strong>Games Played:</strong> {gamesPlayed}</p>
          </div>
        )}
      </div>
  )
}

export default PlayerStatsInfo
