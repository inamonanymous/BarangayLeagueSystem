import { type ConfiguredDivision } from '../../shared/api/seasons'
import SelectionTabs, { selectedTabId } from '../../shared/components/SelectionTabs'
import StatisticConfigurationEditor from './StatisticConfigurationEditor'
import { SeasonSportForm, SeasonDivisionForm } from './SeasonSetupForms'
import { errorMessage, useSeasonSetup } from './useSeasonSetup'

interface Props {
  seasonId: number
  isAdmin: boolean
}

function SeasonSetupSection({ seasonId, isAdmin }: Props) {
  const model = useSeasonSetup(seasonId)
  const { selectedSport, setSelectedSport, selectedDivisions, setSelectedDivisions, editingSport, setEditingSport, editingDivision, setEditingDivision, error, configurationQuery, editSport, removeSport, editDivision, removeDivision } = model

  if (configurationQuery.isPending) return <p>Loading season configuration...</p>
  if (configurationQuery.isError) return (
    <div>
      <p role="alert">{errorMessage(configurationQuery.error)}</p>
      <button type="button" onClick={() => { void configurationQuery.refetch() }}>Retry</button>
    </div>
  )
  const configuration = configurationQuery.data
  if (!configuration) return <p role="alert">Season configuration is unavailable.</p>
  const open = configuration.season.season_status === 'PLANNING' || configuration.season.season_status === 'REGISTRATION'
  const activeSportId = selectedTabId(configuration.sports.map((sport) => sport.id), selectedSport)

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <h2>Season setup</h2>
      {!isAdmin ? <p role="status">Only an Administrator can manage season configuration.</p> : null}
      {!open ? <p role="status">Sports and divisions are read-only outside Planning or Registration.</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {isAdmin && open ? (
        <SeasonSportForm model={model} />
      ) : null}
      <section id="season-divisions">
        <h3>Sports and divisions</h3>
        <p className="muted-help">Choose a sport to manage its divisions and statistics.</p>
        {!configuration.sports.length ? <p>No sports in this season yet.</p> : null}
        <SelectionTabs label="Sports" selectedId={selectedSport} onSelect={setSelectedSport}
          items={configuration.sports.map((sport) => {
            return {
              id: sport.id, label: sport.name,
              content: (
                <article style={{ padding: '1rem', background: 'white', border: '1px solid #d5d9de', borderRadius: '6px' }}>
                  {isAdmin && open && editingSport?.id === sport.id ? (
                    <div>
                      <input aria-label="Sport name" value={editingSport.name} onChange={(event) => setEditingSport({ ...editingSport, name: event.target.value })} />
                      <input aria-label="Sport description" value={editingSport.description} onChange={(event) => setEditingSport({ ...editingSport, description: event.target.value })} />
                      <button type="button" disabled={editSport.isPending} onClick={() => editSport.mutate(editingSport)}>Save sport</button>
                      <button type="button" onClick={() => setEditingSport(null)}>Cancel</button>
                    </div>
                  ) : (
                    <>
                      <h4>{sport.name}</h4>
                      {sport.description ? <p>{sport.description}</p> : null}
                      {isAdmin && open ? <>
                        <button type="button" onClick={() => setEditingSport({ id: sport.id, name: sport.name, description: sport.description ?? '' })}>Edit sport</button>
                        <button type="button" disabled={removeSport.isPending} onClick={() => {
                          if (window.confirm(`Remove ${sport.name} and its divisions from this season?`)) removeSport.mutate(sport.id)
                        }}>Remove sport</button>
                      </> : null}
                    </>
                  )}
                  <StatisticConfigurationEditor sportId={sport.id} isAdmin={isAdmin} isActive={sport.id === activeSportId} />
                  {sport.divisions.length ? (
                    <SelectionTabs label={`${sport.name} divisions`} selectedId={selectedDivisions[sport.id] ?? null}
                      onSelect={(id) => setSelectedDivisions((previous) => ({ ...previous, [sport.id]: id }))}
                      items={sport.divisions.map((division) => ({
                        id: division.id, label: division.name,
                        content: (
                          <div>
                            {isAdmin && open && editingDivision?.id === division.id ? (
                              <div>
                                <label>
                                  Division name
                                  <input aria-label="Division name" value={editingDivision.name} onChange={(event) => setEditingDivision({ ...editingDivision, name: event.target.value })} />
                                </label>
                                <label>
                                  Gender policy
                                  <select aria-label="Gender policy" value={editingDivision.gender_policy} onChange={(event) => setEditingDivision({ ...editingDivision, gender_policy: event.target.value as ConfiguredDivision['gender_policy'] })}>
                                    <option value="ANY">Any</option><option value="MALE_ONLY">Male only</option><option value="FEMALE_ONLY">Female only</option>
                                  </select>
                                </label>
                                <label>
                                  Minimum age limit
                                  <input aria-label="Minimum age limit" type="number" min="1" value={editingDivision.minimum_age_limit ?? ''} onChange={(event) => setEditingDivision({ ...editingDivision, minimum_age_limit: Number(event.target.value) })} />
                                </label>
                                <label>
                                  Maximum age limit
                                  <input aria-label="Maximum age limit" type="number" min="1" value={editingDivision.maximum_age_limit ?? ''} onChange={(event) => setEditingDivision({ ...editingDivision, maximum_age_limit: Number(event.target.value) })} />
                                </label>
                                <label>
                                  Minimum roster size
                                  <input aria-label="Minimum roster size" type="number" min="1" value={editingDivision.minimum_roster_size} onChange={(event) => setEditingDivision({ ...editingDivision, minimum_roster_size: Number(event.target.value) })} />
                                </label>
                                <label>
                                  Maximum roster size
                                  <input aria-label="Maximum roster size" type="number" min="1" value={editingDivision.maximum_roster_size} onChange={(event) => setEditingDivision({ ...editingDivision, maximum_roster_size: Number(event.target.value) })} />
                                </label>
                                <button type="button" disabled={editDivision.isPending} onClick={() => editDivision.mutate(editingDivision)}>Save division</button>
                                <button type="button" onClick={() => setEditingDivision(null)}>Cancel</button>
                              </div>
                            ) : <>
                              <span>{division.name} · {division.gender_policy} · Roster {division.minimum_roster_size}-{division.maximum_roster_size} · Age {division.minimum_age_limit}-{division.maximum_age_limit}</span>
                              {isAdmin && open ? <>
                                <button type="button" onClick={() => setEditingDivision(division)}>Edit division</button>
                                <button type="button" disabled={removeDivision.isPending} onClick={() => {
                                  if (window.confirm(`Remove ${division.name} from ${sport.name}?`)) removeDivision.mutate({ sportId: sport.id, divisionId: division.id })
                                }}>Remove division</button>
                              </> : null}
                            </>}
                          </div>
                        ),
                      }))}
                    />
                  ) : <p>No divisions in this sport yet.</p>}
                  {isAdmin && open && sport.id === activeSportId ? (
                    <SeasonDivisionForm model={model} sportId={sport.id} sportName={sport.name} />
                  ) : null}
                </article>
              ),
            }
          })}
        />
      </section>
    </div>
  )
}

export default SeasonSetupSection
