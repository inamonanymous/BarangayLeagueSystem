import { useNavigate } from 'react-router-dom'
import { type Player } from '../../shared/api/players'
import TableFilters, { matchesTableFilters, type TableFilterColumn } from '../../shared/components/TableFilters'
import { playerErrorMessage, type usePlayers } from './usePlayers'

function PlayerTable({ model }: { model: ReturnType<typeof usePlayers> }) {
  const navigate = useNavigate()
  const { playersQuery, filters, setFilters, setSelectedPlayer, setPlayerModalMode, archiveMutation } = model
  const columns: TableFilterColumn<Player>[] = [
    { id: 'player', label: 'Player', value: (player) => [player.first_name, player.middle_name, player.last_name].filter(Boolean).join(' ') },
    { id: 'birthdate', label: 'Birthdate', value: (player) => player.birthdate },
    { id: 'gender', label: 'Gender', value: (player) => player.gender },
    { id: 'address', label: 'Address', value: (player) => player.address },
    { id: 'status', label: 'Status', value: (player) => player.is_archived ? 'Archived' : 'Active' },
    { id: 'actions', label: 'Actions', value: (player) => player.is_archived ? 'View Restore' : 'Edit Archive' },
  ]
  const visiblePlayers = playersQuery.data?.filter((player) => matchesTableFilters(player, columns, filters)) ?? []

  return (
    <>
      {playersQuery.isPending ? <p>Loading players...</p> : null}
      {playersQuery.isError ? <p role="alert">{playerErrorMessage(playersQuery.error)}</p> : null}
      {playersQuery.data?.length === 0 ? <p>No players found.</p> : null}
      {playersQuery.data?.length ? (
        <>
        <TableFilters name="players" columns={columns} filters={filters} onChange={setFilters}
          visibleCount={visiblePlayers.length} totalCount={playersQuery.data.length} />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white' }}>
            <thead><tr style={{ textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>
              <th style={{ padding: '0.65rem' }}>Player</th><th style={{ padding: '0.65rem' }}>Birthdate</th><th style={{ padding: '0.65rem' }}>Gender</th><th style={{ padding: '0.65rem' }}>Address</th><th style={{ padding: '0.65rem' }}>Status</th><th style={{ padding: '0.65rem' }}>Actions</th>
            </tr></thead>
            <tbody>{visiblePlayers.map((player) => (
              <tr key={player.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '0.65rem' }}>{[player.first_name, player.middle_name, player.last_name].filter(Boolean).join(' ')}</td>
                <td style={{ padding: '0.65rem' }}>{player.birthdate}</td>
                <td style={{ padding: '0.65rem' }}>{player.gender}</td>
                <td style={{ padding: '0.65rem' }}>{player.address}</td>
                <td style={{ padding: '0.65rem' }}>{player.is_archived ? 'Archived' : 'Active'}</td>
                <td style={{ padding: '0.65rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlayer(player)
                        setPlayerModalMode('view')
                      }}
                    >
                      View
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/players/${player.id}/stats`)}
                      title="View player statistics"
                    >
                      Stats
                    </button>

                    {!player.is_archived ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPlayer(player)
                          setPlayerModalMode('edit')
                        }}
                      >
                        Edit
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={archiveMutation.isPending}
                      onClick={() => archiveMutation.mutate({
                        playerId: player.id,
                        archived: !player.is_archived
                      })}
                    >
                      {player.is_archived ? 'Restore' : 'Archive'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        </>
      ) : null}
    </>
  )
}

export default PlayerTable
