import { useNavigate, useParams } from 'react-router-dom'
import { useCurrentUser } from '../auth/useCurrentUser'
import { usePlayerStats } from './usePlayerStats'
import PlayerStatsInfo from './PlayerStatsInfo'
import PlayerStatsTable from './PlayerStatsTable'

export default function PlayerStatsPage() {
  const navigate = useNavigate()
  const { playerId: playerIdParam } = useParams<{ playerId: string }>()
  const { data: currentUser, isPending: userPending } = useCurrentUser()
  const playerId = parseInt(playerIdParam || '0', 10)

  const model = usePlayerStats(playerId)
  const { playersQuery } = model
  const player = playersQuery.data?.find(p => p.id === playerId)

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

      <PlayerStatsInfo player={player} model={model} />
      <PlayerStatsTable model={model} />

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
