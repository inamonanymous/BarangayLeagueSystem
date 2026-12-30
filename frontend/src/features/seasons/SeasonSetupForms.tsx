import { type ConfiguredDivision } from '../../shared/api/seasons'
import type { useSeasonSetup } from './useSeasonSetup'

type Model = ReturnType<typeof useSeasonSetup>

export function SeasonSportForm({ model }: { model: Model }) {
  const { sportName, setSportName, sportDescription, setSportDescription, setError, createSport } = model
  return (
    <form onSubmit={(event) => { event.preventDefault(); setError(''); createSport.mutate() }}>
          <h3>Add sport to this season</h3>
          <label>Sport name <input required maxLength={100} value={sportName} onChange={(event) => setSportName(event.target.value)} /></label>
          <label>Description <input value={sportDescription} onChange={(event) => setSportDescription(event.target.value)} /></label>
          <button type="submit" disabled={createSport.isPending}>Create sport</button>
        </form>
  )
}

export function SeasonDivisionForm({ model, sportId, sportName }: { model: Model; sportId: number; sportName: string }) {
  const { divisionName, setDivisionName, genderPolicy, setGenderPolicy, minimumAge, setMinimumAge, maximumAge, setMaximumAge, minimumRoster, setMinimumRoster, maximumRoster, setMaximumRoster, setError, createDivision } = model
  return (
    <form onSubmit={(event) => { event.preventDefault(); setError(''); createDivision.mutate(sportId) }}>
                      <h5>Add division to {sportName}</h5>
                      <label>Division name <input required maxLength={100} value={divisionName} onChange={(event) => setDivisionName(event.target.value)} /></label>
                      <label>Gender policy <select value={genderPolicy} onChange={(event) => setGenderPolicy(event.target.value as ConfiguredDivision['gender_policy'])}>
                        <option value="ANY">Any</option><option value="MALE_ONLY">Male only</option><option value="FEMALE_ONLY">Female only</option>
                      </select></label>
                      <label>Minimum roster <input required type="number" min="1" value={minimumRoster} onChange={(event) => setMinimumRoster(event.target.value)} /></label>
                      <label>Maximum roster <input required type="number" min="1" value={maximumRoster} onChange={(event) => setMaximumRoster(event.target.value)} /></label>
                      <label>Minimum age <input required type="number" min="1" value={minimumAge} onChange={(event) => setMinimumAge(event.target.value)} /></label>
                      <label>Maximum age <input required type="number" min="1" value={maximumAge} onChange={(event) => setMaximumAge(event.target.value)} /></label>
                      <button type="submit" disabled={createDivision.isPending}>Create division</button>
                    </form>
  )
}
