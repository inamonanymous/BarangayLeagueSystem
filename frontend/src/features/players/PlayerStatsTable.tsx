import { getApiErrorMessage } from '../../shared/api/errors'
import { type StatisticType } from '../../shared/api/statistics'
import type { usePlayerStats } from './usePlayerStats'

function errorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not load data.', { validationErrors: true })
}

function PlayerStatsTable({ model }: { model: ReturnType<typeof usePlayerStats> }) {
  const { selectedSeasonSportId, statisticConfigQuery, playerStatsQuery } = model
  const displayStats = statisticConfigQuery.data?.types || []
  const stats = playerStatsQuery.data?.stats || {}
  const averages = playerStatsQuery.data?.season_averages || {}
  const gamesPlayed = playerStatsQuery.data?.games_played || 0
  return (
    <>
      {/* Statistics Table */}
      {statisticConfigQuery.isPending && <div>Loading statistics configuration...</div>}
      {playerStatsQuery.isPending && <div>Loading player statistics...</div>}

      {playerStatsQuery.isError && (
        <div className="error">
          Error loading statistics: {errorMessage(playerStatsQuery.error)}
        </div>
      )}

      {playerStatsQuery.data && displayStats.length > 0 ? (
        <div className="player-stats__table">
          <h2>Performance Statistics</h2>

          {gamesPlayed === 0 ? (
            <p className="no-stats">No games played in this season.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Statistic</th>
                  <th>Abbreviation</th>
                  <th>Total</th>
                  <th>Per Game Average</th>
                </tr>
              </thead>
              <tbody>
                {displayStats.map((stat: StatisticType) => (
                  <tr key={stat.id}>
                    <td>
                      <strong>{stat.name}</strong>
                      {stat.is_scoring && <span className="scoring-badge">Scoring</span>}
                    </td>
                    <td>{stat.abbreviation}</td>
                    <td>{(stats[stat.name] || 0).toFixed(2)}</td>
                    <td>{(averages[stat.name] || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        !statisticConfigQuery.isPending && !playerStatsQuery.isPending && (
          <div className="no-data">
            {selectedSeasonSportId
              ? 'No statistics configured for this sport.'
              : 'Select a season and sport to view statistics.'}
          </div>
        )
      )}
    </>
  )
}

export default PlayerStatsTable
