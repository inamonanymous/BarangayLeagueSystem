import { Link } from 'react-router-dom'
import { type Season, type SeasonStatus } from '../../shared/api/seasons'
import TableFilters, { matchesTableFilters, type TableFilterColumn } from '../../shared/components/TableFilters'
import { seasonErrorMessage, type useSeasons } from './useSeasons'

const nextSeasonStatus: Partial<Record<SeasonStatus, SeasonStatus>> = {
  PLANNING: 'REGISTRATION',
  REGISTRATION: 'ONGOING',
  ONGOING: 'COMPLETED',
  COMPLETED: 'ARCHIVED',
}

function SeasonTable({ model, isAdmin }: { model: ReturnType<typeof useSeasons>; isAdmin: boolean }) {
  const { filters, setFilters, seasonsQuery, transitionMutation, voterRuleMutation, transitionError, setTransitionError } = model
  const columns: TableFilterColumn<Season>[] = [
    { id: 'season', label: 'Season', value: (season) => `${season.name} ${season.year}` },
    { id: 'registration', label: 'Registration', value: (season) => `${season.registration_start_date ?? 'Not set'} to ${season.registration_end_date ?? 'Not set'}` },
    { id: 'competition', label: 'Competition', value: (season) => `${season.start_date ?? 'Not set'} to ${season.end_date ?? 'Not set'}` },
    { id: 'status', label: 'Status', value: (season) => season.season_status },
    { id: 'voter', label: 'Voter rule', value: (season) => season.voter_required ? 'Required for adults' : 'Not required' },
    { id: 'workspace', label: 'Season workspace', value: () => 'Open season' },
    ...(isAdmin ? [{
      id: 'action', label: 'Action', value: (season: Season) => [
        nextSeasonStatus[season.season_status] ? `Move to ${nextSeasonStatus[season.season_status]}` : 'Complete',
        ...(season.season_status === 'PLANNING' || season.season_status === 'REGISTRATION' ? ['Archive'] : []),
      ].join(' '),
    }] : []),
  ]
  const visibleSeasons = seasonsQuery.data?.filter((season) => matchesTableFilters(season, columns, filters)) ?? []

  return (
      <section>
        {seasonsQuery.isPending ? <p>Loading seasons...</p> : null}
        {seasonsQuery.isError ? <p role="alert">{seasonErrorMessage(seasonsQuery.error)}</p> : null}
        {seasonsQuery.data?.length === 0 ? <p>No seasons have been created yet.</p> : null}
        {seasonsQuery.data && seasonsQuery.data.length > 0 ? (
          <>
          <TableFilters name="seasons" columns={columns} filters={filters} onChange={setFilters}
            visibleCount={visibleSeasons.length} totalCount={seasonsQuery.data.length} />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>
                  <th style={{ padding: '0.75rem' }}>Season</th>
                  <th style={{ padding: '0.75rem' }}>Registration</th>
                  <th style={{ padding: '0.75rem' }}>Competition</th>
                  <th style={{ padding: '0.75rem' }}>Status</th>
                  <th style={{ padding: '0.75rem' }}>Voter rule</th>
                  <th style={{ padding: '0.75rem' }}>Season workspace</th>
                  {isAdmin ? <th style={{ padding: '0.75rem' }}>Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {visibleSeasons.map((season) => (
                  <tr key={season.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '0.75rem' }}>{season.name} ({season.year})</td>
                    <td style={{ padding: '0.75rem' }}>{season.registration_start_date ?? 'Not set'} to {season.registration_end_date ?? 'Not set'}</td>
                    <td style={{ padding: '0.75rem' }}>{season.start_date ?? 'Not set'} to {season.end_date ?? 'Not set'}</td>
                    <td style={{ padding: '0.75rem' }}>{season.season_status}</td>
                    <td style={{ padding: '0.75rem' }}>
                      {isAdmin && season.season_status === 'PLANNING' ? (
                        <label><input type="checkbox" checked={season.voter_required} disabled={voterRuleMutation.isPending || transitionMutation.isPending}
                          onChange={(event) => voterRuleMutation.mutate({ season, required: event.target.checked })} /> Required for adults</label>
                      ) : season.voter_required ? 'Required for adults' : 'Not required'}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <Link to={`/seasons/${season.id}/configuration`}>Open season</Link>
                    </td>
                    {isAdmin ? (
                      <td style={{ padding: '0.75rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {nextSeasonStatus[season.season_status] ? (
                            <button
                              type="button"
                              disabled={transitionMutation.isPending}
                              onClick={() => {
                                setTransitionError(null)
                                transitionMutation.mutate({ season, status: nextSeasonStatus[season.season_status]! })
                              }}
                            >
                              Move to {nextSeasonStatus[season.season_status]}
                            </button>
                          ) : null}
                          {season.season_status === 'PLANNING' || season.season_status === 'REGISTRATION' ? (
                            <button
                              type="button"
                              disabled={transitionMutation.isPending}
                              onClick={() => {
                                setTransitionError(null)
                                transitionMutation.mutate({ season, status: 'ARCHIVED' })
                              }}
                            >
                              Archive
                            </button>
                          ) : null}
                          {!nextSeasonStatus[season.season_status] && season.season_status !== 'PLANNING' && season.season_status !== 'REGISTRATION' ? 'Complete' : null}
                          {transitionError?.seasonId === season.id ? (
                            <p role="alert" style={{ flexBasis: '100%', color: '#b91c1c', margin: 0 }}>
                              {transitionError.message}
                            </p>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        ) : null}
      </section>
  )
}

export default SeasonTable
