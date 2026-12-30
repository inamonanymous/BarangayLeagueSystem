import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { createSeasonDivision, createSeasonSport, removeDivisionFromSeasonSport, removeSportFromSeason, updateSeasonDivision, updateSeasonSport, type ConfiguredDivision } from '../../shared/api/seasons'
import { queryKeys } from '../../shared/queryKeys'
import { seasonConfigurationOptions, seasonDataStaleTime } from './queryOptions'

export function errorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Request failed.', { validationErrors: true, useErrorMessage: true })
}

export function useSeasonSetup(seasonId: number) {
  const queryClient = useQueryClient()
  const [sportName, setSportName] = useState('')
  const [sportDescription, setSportDescription] = useState('')
  const [divisionName, setDivisionName] = useState('')
  const [genderPolicy, setGenderPolicy] = useState<ConfiguredDivision['gender_policy']>('ANY')
  const [minimumAge, setMinimumAge] = useState('12')
  const [maximumAge, setMaximumAge] = useState('65')
  const [minimumRoster, setMinimumRoster] = useState('5')
  const [maximumRoster, setMaximumRoster] = useState('15')
  const [selectedSport, setSelectedSport] = useState<number | null>(null)
  const [selectedDivisions, setSelectedDivisions] = useState<Record<number, number>>({})
  const [editingSport, setEditingSport] = useState<{ id: number; name: string; description: string } | null>(null)
  const [editingDivision, setEditingDivision] = useState<ConfiguredDivision | null>(null)
  const [error, setError] = useState('')
  const queryKey = queryKeys.seasons.configuration(seasonId)
  const configurationQuery = useQuery({
    ...seasonConfigurationOptions(seasonId),
    enabled: Number.isInteger(seasonId) && seasonId > 0,
    staleTime: seasonDataStaleTime,
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey })
  const onError = (caught: unknown) => setError(errorMessage(caught))
  const onSuccess = async () => { setError(''); await refresh() }
  const createSport = useMutation({
    mutationFn: () => createSeasonSport(seasonId, sportName.trim(), sportDescription.trim()),
    onSuccess: async (sport) => {
      setSportName(''); setSportDescription(''); setSelectedSport(sport.id)
      await onSuccess()
    },
    onError,
  })
  const editSport = useMutation({
    mutationFn: (sport: { id: number; name: string; description: string }) =>
      updateSeasonSport(seasonId, sport.id, sport.name.trim(), sport.description.trim()),
    onSuccess: async () => { setEditingSport(null); await onSuccess() },
    onError,
  })
  const removeSport = useMutation({
    mutationFn: (id: number) => removeSportFromSeason(seasonId, id),
    onSuccess, onError,
  })
  const createDivision = useMutation({
      mutationFn: (sportId: number) => createSeasonDivision(sportId, {
        name: divisionName.trim(),
        gender_policy: genderPolicy,
        minimum_roster_size: Number(minimumRoster),
        maximum_roster_size: Number(maximumRoster),
        minimum_age_limit: minimumAge.trim() === "" ? null : Number(minimumAge),
        maximum_age_limit: maximumAge.trim() === "" ? null : Number(maximumAge),
      }),
    onSuccess: async (division) => {
      setDivisionName('')
      setSelectedDivisions((previous) => ({ ...previous, [division.season_sport_id]: division.id }))
      await onSuccess()
    },
    onError,
  })
  const editDivision = useMutation({
    mutationFn: (division: ConfiguredDivision) => updateSeasonDivision(division.season_sport_id, division.id, {
      name: division.name.trim(), gender_policy: division.gender_policy,
      minimum_roster_size: division.minimum_roster_size, maximum_roster_size: division.maximum_roster_size,
      minimum_age_limit: division.minimum_age_limit,
      maximum_age_limit: division.maximum_age_limit,
    }),
    onSuccess: async () => { setEditingDivision(null); await onSuccess() },
    onError,
  })
  const removeDivision = useMutation({
    mutationFn: ({ sportId, divisionId }: { sportId: number; divisionId: number }) =>
      removeDivisionFromSeasonSport(sportId, divisionId),
    onSuccess, onError,
  })

  return {
    sportName, setSportName, sportDescription, setSportDescription, divisionName, setDivisionName,
    genderPolicy, setGenderPolicy, minimumAge, setMinimumAge, maximumAge, setMaximumAge,
    minimumRoster, setMinimumRoster, maximumRoster, setMaximumRoster, selectedSport, setSelectedSport,
    selectedDivisions, setSelectedDivisions, editingSport, setEditingSport, editingDivision, setEditingDivision,
    error, setError, configurationQuery, createSport, editSport, removeSport, createDivision, editDivision, removeDivision,
  }
}
