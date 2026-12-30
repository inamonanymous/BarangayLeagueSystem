import { type StatisticType } from '../../shared/api/statistics'
import SelectionTabs from '../../shared/components/SelectionTabs'
import TableFilters, { emptyTableFilters, matchesTableFilters, type TableFilterColumn } from '../../shared/components/TableFilters'
import { useGameStatistics } from './useGameStatistics'
import PlayerTotalsRow from './PlayerTotalsRow'

interface Props {
  gameId: number
  homeTeamId: number
  awayTeamId: number
  canEdit: boolean
  onEditingChange: (editing: boolean) => void
  onSaved: () => Promise<void>
}

interface StatisticsFilterRow {
  jersey: string
  name: string
  status: 'PLAYED' | 'DNP' | null
  values: Record<string, string>
}

function statisticsColumns(types: StatisticType[]): TableFilterColumn<StatisticsFilterRow>[] {
  return [
    { id: 'jersey', label: 'Jersey number', value: (player) => player.jersey },
    { id: 'player', label: 'Player', value: (player) => player.name },
    { id: 'participation', label: 'Participation', value: (player) => player.status === 'PLAYED' ? 'Played' : player.status === 'DNP' ? 'DNP' : 'Not marked' },
    ...types.map((stat) => ({
      id: `stat-${stat.id}`, label: `${stat.name} (${stat.abbreviation})`,
      value: (player: StatisticsFilterRow) => player.status === 'PLAYED' ? player.values[String(stat.id)] || 'Not entered' : '—',
    })),
  ]
}

function GameStatisticsPanel({ gameId, homeTeamId, awayTeamId, canEdit, onEditingChange, onSaved }: Props) {
  const {
    open, setOpen, draft, setDraft, selectedTeamId, setSelectedTeamId, validationError, setValidationError,
    tableFilters, focusedPlayer, setFocusedPlayer, setTeamFilters, query, save, message,
    conflict, closeDraft, discardAndReload,
  } = useGameStatistics(gameId, onEditingChange, onSaved)

  return (
    <section>
      <h2>Player statistics</h2>
      <button type="button" aria-expanded={open} disabled={draft !== null} onClick={() => setOpen(!open)}>{open ? 'Hide player statistics' : 'View player statistics'}</button>
      {open && query.isPending ? <p>Loading player statistics...</p> : null}
      {open && query.isError ? <p role="alert">Could not load player statistics.</p> : null}
      {open && query.data ? <>
        {!query.data.configuration.types.length ? <p>No sport statistics configured. An Administrator must configure them before finalization.</p> : null}
        {query.data.configuration.types.length ? <p className="muted-help">Player totals add entered values for players marked Played. Partial totals have missing or invalid values, or unmarked players. Unattributed team points are separate. When a scoring statistic is configured, saving updates the score using entered values and team points; missing values count as zero until entered.</p> : null}
        {draft ? (
          <form className="box-score-form" noValidate onChangeCapture={() => setValidationError('')} onSubmit={(event) => {
            event.preventDefault()
            const invalid = Array.from(event.currentTarget.querySelectorAll('input, select'))
              .find((element) => element instanceof HTMLInputElement && !element.validity.valid)
            if (invalid instanceof HTMLInputElement) {
              const teamId = Number(invalid.closest('[data-team-id]')?.getAttribute('data-team-id'))
              const teamName = query.data.teams.find((team) => team.team_id === teamId)?.name ?? 'Team'
              const player = invalid.closest('[data-player-name]')?.getAttribute('data-player-name')
              const field = invalid.getAttribute('data-stat-name') ?? invalid.closest('label')?.textContent?.trim() ?? 'Statistic'
              setSelectedTeamId(teamId)
              setTeamFilters(`edit-${teamId}`, emptyTableFilters())
              setValidationError(`${teamName}${player && player !== teamName ? ` - ${player}` : ''} - ${field}: ${invalid.validationMessage}`)
              return
            }
            setValidationError('')
            save.mutate(draft)
          }}>
            <p className="muted-help">Mark every rostered player Played or DNP. Columns marked * are required for players who played before finalization.</p>
            <p className="muted-help">Switch between teams to edit their statistics. Save applies changes to both teams.</p>
            <SelectionTabs label="Teams for player statistics" selectedId={selectedTeamId} onSelect={setSelectedTeamId}
              items={draft.teams.map((team, teamIndex) => {
                const teamData = query.data.teams.find((item) => item.team_id === team.team_id)
                const teamName = teamData?.name ?? `Team #${team.team_id}`
                const side = team.team_id === homeTeamId ? 'Home' : team.team_id === awayTeamId ? 'Away' : null
                const filterKey = `edit-${team.team_id}`
                const filters = tableFilters[filterKey] ?? emptyTableFilters()
                const columns = statisticsColumns(query.data.configuration.types)
                const isVisible = (player: typeof team.players[number]) => {
                  const playerData = teamData?.players.find((item) => item.player_id === player.player_id)
                  return (focusedPlayer?.teamId === team.team_id && focusedPlayer.playerId === player.player_id)
                    || matchesTableFilters({
                      jersey: playerData?.jersey_number ?? '—', name: playerData?.name ?? `Player #${player.player_id}`,
                      status: player.status, values: player.values,
                    }, columns, filters)
                }
                return {
                  id: team.team_id,
                  label: side ? `${teamName} (${side})` : teamName,
                  content: <div data-team-id={team.team_id}>
                    {query.data.configuration.allow_team_points ? <label className="box-score-team-points">Unattributed team points
                      <input type="number" min="0" max="2147483647" step="1" value={team.team_points ?? ''} onChange={(event) => {
                        const value = event.target.value
                        setDraft({ ...draft, teams: draft.teams.map((item, i) => i === teamIndex ? { ...item, team_points: value === '' ? null : Number(value) } : item) })
                      }} />
                    </label> : null}
                    {!team.players.length ? <p>No players on this roster.</p> : (
                      <>
                      <TableFilters name={`${teamName} player statistics`} columns={columns} filters={filters}
                        onChange={(value) => setTeamFilters(filterKey, value)}
                        visibleCount={team.players.filter(isVisible).length} totalCount={team.players.length} />
                      <p className="muted-help">Team totals include all players, even when filtered. Hidden players are still saved and validated.</p>
                      <div className="box-score-scroll" role="region" aria-label={`${teamName} statistics table`} tabIndex={0}>
                        <table className="box-score">
                          <caption>{teamName} player statistics</caption>
                          <thead><tr>
                            <th scope="col">#</th><th scope="col">Player</th><th scope="col">Participation</th>
                            {query.data.configuration.types.map((stat) => <th key={stat.id} scope="col"><abbr title={stat.name}>{stat.abbreviation}</abbr>{stat.required ? ' *' : ''}</th>)}
                          </tr></thead>
                          <tbody>{team.players.map((player, playerIndex) => {
                            const playerData = teamData?.players.find((item) => item.player_id === player.player_id)
                            const playerName = playerData?.name ?? `Player #${player.player_id}`
                            const updatePlayer = (change: typeof player) => setDraft({
                              ...draft,
                              teams: draft.teams.map((item, i) => i === teamIndex ? {
                                ...item, players: item.players.map((entry, j) => j === playerIndex ? change : entry),
                              } : item),
                            })
                            return <tr key={player.player_id} data-player-name={playerName} hidden={!isVisible(player)}
                              onFocusCapture={() => setFocusedPlayer({ teamId: team.team_id, playerId: player.player_id })}
                              onBlurCapture={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget)) setFocusedPlayer(null)
                              }}>
                              <td>{playerData?.jersey_number ?? '—'}</td>
                              <th scope="row">{playerName}</th>
                              <td><select aria-label={`Participation for ${playerName}`} value={player.status ?? ''} onChange={(event) => {
                                const status = event.target.value === 'PLAYED' ? 'PLAYED' : event.target.value === 'DNP' ? 'DNP' : null
                                updatePlayer({ ...player, status, values: status === 'PLAYED' ? player.values : {} })
                              }}>
                                <option value="">Not marked</option><option value="PLAYED">Played</option><option value="DNP">DNP</option>
                              </select></td>
                              {query.data.configuration.types.map((stat) => <td key={stat.id}>
                                {player.status === 'PLAYED' ? <input type="number" step={stat.is_scoring ? '1' : '0.01'} min={stat.is_scoring ? '0' : undefined}
                                  aria-label={`${stat.name}${stat.required ? ' (required)' : ''} for ${playerName}`} data-stat-name={stat.name}
                                  value={player.values[String(stat.id)] ?? ''} onChange={(event) => updatePlayer({
                                    ...player, values: { ...player.values, [String(stat.id)]: event.target.value },
                                  })} /> : '—'}
                              </td>)}
                            </tr>
                          })}</tbody>
                          <PlayerTotalsRow players={team.players} types={query.data.configuration.types} />
                        </table>
                      </div>
                      </>
                    )}
                  </div>,
                }
              })} />
            {validationError ? <p role="alert">{validationError}</p> : null}
            <button type="submit" disabled={save.isPending || conflict}>Save player statistics</button>
            <button type="button" disabled={save.isPending} onClick={closeDraft}>Cancel</button>
            {save.isError ? <p role="alert">{message}</p> : null}
            {conflict ? <button type="button" disabled={save.isPending} onClick={discardAndReload}>Discard my entries and load latest</button> : null}
          </form>
        ) : <>
          {query.data.teams.map((team) => {
            const filterKey = `view-${team.team_id}`
            const filters = tableFilters[filterKey] ?? emptyTableFilters()
            const columns = statisticsColumns(query.data.configuration.types)
            const visiblePlayers = team.players.filter((player) => matchesTableFilters({
              jersey: player.jersey_number, name: player.name, status: player.status, values: player.values,
            }, columns, filters))
            return <div key={team.team_id} className="box-score-team">
            <h3>{team.name}{team.team_id === homeTeamId ? ' (Home)' : team.team_id === awayTeamId ? ' (Away)' : ''}</h3>
            {query.data.configuration.allow_team_points ? <p>Team points: {team.team_points ?? 'not entered'}</p> : null}
            {!team.players.length ? <p>No players on this roster.</p> : (
              <>
              <TableFilters name={`${team.name} player statistics`} columns={columns} filters={filters}
                onChange={(value) => setTeamFilters(filterKey, value)}
                visibleCount={visiblePlayers.length} totalCount={team.players.length} />
              <p className="muted-help">Team totals include all players, even when filtered.</p>
              <div className="box-score-scroll" role="region" aria-label={`${team.name} statistics table`} tabIndex={0}>
                <table className="box-score">
                  <caption>{team.name} player statistics</caption>
                  <thead><tr>
                    <th scope="col">#</th><th scope="col">Player</th><th scope="col">Participation</th>
                    {query.data.configuration.types.map((stat) => <th key={stat.id} scope="col"><abbr title={stat.name}>{stat.abbreviation}</abbr></th>)}
                  </tr></thead>
                  <tbody>{visiblePlayers.map((player) => <tr key={player.player_id}>
                    <td>{player.jersey_number}</td><th scope="row">{player.name}</th>
                    <td>{player.status === 'PLAYED' ? 'Played' : player.status === 'DNP' ? 'DNP' : 'Not marked'}</td>
                    {query.data.configuration.types.map((stat) => <td key={stat.id}>
                      {player.status === 'PLAYED' ? player.values[String(stat.id)] ?? 'Not entered' : '—'}
                    </td>)}
                  </tr>)}</tbody>
                  <PlayerTotalsRow players={team.players} types={query.data.configuration.types} />
                </table>
              </div>
              </>
            )}
          </div>})}
          {canEdit && query.data.configuration.types.length ? <button type="button" disabled={save.isPending} onClick={() => {
            save.reset()
            setSelectedTeamId(null)
            setValidationError('')
            setDraft({ stats_version: query.data.stats_version, teams: query.data.teams.map((team) => ({
              team_id: team.team_id, team_points: team.team_points,
              players: team.players.map(({ player_id, status, values }) => ({ player_id, status, values: { ...values } })),
            })) })
            onEditingChange(true)
          }}>Enter or edit player statistics</button> : null}
        </>}
      </> : null}
    </section>
  )
}

export default GameStatisticsPanel
