import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import {
  getPlayers,
  getSeasons,
  getSeasonConfiguration,
  getPlayerSeasonStats,
  getStatisticConfiguration,
  type StatisticType,
} from '../../shared/api/seasons'
import { useCurrentUser } from '../auth/useCurrentUser'

interface ApiErrorResponse {
  message?: string
  errors?: Record<string, string[]>
}

function errorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const response = error.response?.data as ApiErrorResponse | undefined
    return (response?.errors ? Object.values(response.errors).flat()[0] : undefined)
      ?? response?.message
      ?? 'Could not load data.'
  }
  return 'Could not load data.'
}

export default function PlayerStatsPage() {
  const navigate = useNavigate()
  const { playerId: playerIdParam } = useParams<{ playerId: string }>()
  const { data: currentUser, isPending: userPending } = useCurrentUser()
  const playerId = parseInt(playerIdParam || '0', 10)

  // State for navigation
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null)
  const [selectedSeasonSportId, setSelectedSeasonSportId] = useState<number | null>(null)

  // Queries
  const playersQuery = useQuery({
    queryKey: ['players'],
    queryFn: () => getPlayers(),
  })

  const seasonsQuery = useQuery({
    queryKey: ['seasons'],
    queryFn: () => getSeasons(),
  })

  const player = playersQuery.data?.find(p => p.id === playerId)

  // Auto-select first season on load
  useEffect(() => {
    if (seasonsQuery.data && selectedSeasonId === null && seasonsQuery.data.length > 0) {
      setSelectedSeasonId(seasonsQuery.data[0].id)
    }
  }, [seasonsQuery.data, selectedSeasonId])

  // Get season configuration to find season sports
  const seasonConfigQuery = useQuery({
    queryKey: ['season-configuration', selectedSeasonId],
    queryFn: () => selectedSeasonId ? getSeasonConfiguration(selectedSeasonId) : null,
    enabled: selectedSeasonId !== null,
  })

  // Auto-select first sport on load
  useEffect(() => {
    if (seasonConfigQuery.data?.sports && selectedSeasonSportId === null && seasonConfigQuery.data.sports.length > 0) {
      setSelectedSeasonSportId(seasonConfigQuery.data.sports[0].id)
    }
  }, [seasonConfigQuery.data?.sports, selectedSeasonSportId])

  // Get statistic configuration for the selected sport
  const statisticConfigQuery = useQuery({
    queryKey: ['statistic-configuration', selectedSeasonSportId],
    queryFn: () => selectedSeasonSportId ? getStatisticConfiguration(selectedSeasonSportId) : null,
    enabled: selectedSeasonSportId !== null,
  })

  // Get player stats for selected season and sport
  const playerStatsQuery = useQuery({
    queryKey: ['player-stats', playerId, selectedSeasonId, selectedSeasonSportId],
    queryFn: () => playerId && selectedSeasonId && selectedSeasonSportId
      ? getPlayerSeasonStats(playerId, selectedSeasonId, selectedSeasonSportId)
      : null,
    enabled: playerId > 0 && selectedSeasonId !== null && selectedSeasonSportId !== null,
  })

  if (userPending) {
    return <div>Loading user data...</div>
  }

  if (currentUser?.role !== 'Administrator') {
    return <div className="error">Access denied. Only administrators can view player statistics.</div>
  }

  if (!playerId) {
    return <div className="error">Invalid player ID.</div>
  }

  if (playersQuery.isPending) {
    return <div>Loading player data...</div>
  }

  if (!player) {
    return <div className="error">Player not found.</div>
  }

  const displayStats = statisticConfigQuery.data?.types || []
  const stats = playerStatsQuery.data?.stats || {}
  const averages = playerStatsQuery.data?.season_averages || {}
  const gamesPlayed = playerStatsQuery.data?.games_played || 0

  return (
    <div className="player-stats-page">
      <div className="player-stats__header">
        <button
          type="button"
          onClick={() => navigate('/players')}
          className="back-button"
        >
          ← Back to Players
        </button>
        <h1>
          {player.first_name} {player.last_name} - Season Statistics
        </h1>
      </div>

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
            <p><strong>Team:</strong> {playerStatsQuery.data.team_name || 'Not on roster'}</p>
            <p><strong>Games Played:</strong> {gamesPlayed}</p>
          </div>
        )}
      </div>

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

      <style>{`
        .player-stats-page {
          padding: 2rem;
          max-width: 1200px;
          margin: 0 auto;
        }

        .player-stats__header {
          margin-bottom: 2rem;
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .back-button {
          padding: 0.5rem 1rem;
          background-color: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 0.375rem;
          cursor: pointer;
          font-size: 0.875rem;
          transition: background-color 0.2s;
        }

        .back-button:hover {
          background-color: #e2e8f0;
        }

        .player-stats__header h1 {
          margin: 0;
          font-size: 1.875rem;
        }

        .player-stats__info {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .info-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          padding: 1.5rem;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }

        .info-card h3 {
          margin-top: 0;
          margin-bottom: 1rem;
          font-size: 1.125rem;
          color: #1e293b;
        }

        .info-card p {
          margin: 0.5rem 0;
          font-size: 0.875rem;
          color: #64748b;
        }

        .form-group {
          margin-bottom: 1rem;
        }

        .form-group label {
          display: flex;
          flex-direction: column;
          font-size: 0.875rem;
          font-weight: 500;
          margin-bottom: 0.5rem;
          color: #334155;
        }

        .form-group select {
          margin-top: 0.5rem;
          padding: 0.5rem;
          border: 1px solid #cbd5e1;
          border-radius: 0.375rem;
          font-size: 0.875rem;
        }

        .scoring-badge {
          display: inline-block;
          margin-left: 0.5rem;
          padding: 0.25rem 0.5rem;
          background-color: #fef08a;
          color: #713f12;
          border-radius: 0.25rem;
          font-size: 0.75rem;
          font-weight: 600;
        }

        .player-stats__table {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          padding: 1.5rem;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }

        .player-stats__table h2 {
          margin-top: 0;
          margin-bottom: 1.5rem;
          font-size: 1.25rem;
          color: #1e293b;
        }

        .player-stats__table table {
          width: 100%;
          border-collapse: collapse;
        }

        .player-stats__table th,
        .player-stats__table td {
          padding: 0.75rem;
          text-align: left;
          font-size: 0.875rem;
          border-bottom: 1px solid #e2e8f0;
        }

        .player-stats__table th {
          background-color: #f8fafc;
          font-weight: 600;
          color: #334155;
        }

        .player-stats__table tr:hover {
          background-color: #f8fafc;
        }

        .player-stats__table td:nth-child(3),
        .player-stats__table td:nth-child(4) {
          text-align: right;
          font-family: monospace;
        }

        .no-stats {
          padding: 2rem;
          text-align: center;
          color: #64748b;
          font-style: italic;
        }

        .no-data {
          padding: 2rem;
          text-align: center;
          color: #64748b;
          background-color: #f8fafc;
          border-radius: 0.5rem;
          border: 1px solid #e2e8f0;
        }

        .error {
          padding: 1rem;
          background-color: #fee2e2;
          color: #991b1b;
          border: 1px solid #fecaca;
          border-radius: 0.375rem;
          margin-bottom: 1rem;
        }
      `}</style>
    </div>
  )
}
