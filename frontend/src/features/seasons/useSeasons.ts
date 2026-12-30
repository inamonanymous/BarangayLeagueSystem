import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import {
  createSeason, getSeasons, transitionSeason, updateSeasonVoterRule,
  type CreateSeasonPayload, type Season, type SeasonStatus,
} from '../../shared/api/seasons'
import { emptyTableFilters } from '../../shared/components/TableFilters'
import { queryKeys } from '../../shared/queryKeys'

export function seasonErrorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not complete the request.', { validationErrors: true })
}

export function useSeasons() {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [voterRequired, setVoterRequired] = useState(false)
  const [registrationStartDate, setRegistrationStartDate] = useState('')
  const [registrationEndDate, setRegistrationEndDate] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [formError, setFormError] = useState('')
  const [transitionError, setTransitionError] = useState<{ seasonId: number; message: string } | null>(null)
  const [filters, setFilters] = useState(emptyTableFilters)
  const seasonsQuery = useQuery({ queryKey: queryKeys.seasons.all, queryFn: getSeasons })

  const createSeasonMutation = useMutation({
    mutationFn: createSeason,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.seasons.all })
      setName('')
      setVoterRequired(false)
      setRegistrationStartDate('')
      setRegistrationEndDate('')
      setStartDate('')
      setEndDate('')
      setFormError('')
    },
    onError: (error: unknown) => setFormError(seasonErrorMessage(error)),
  })
  const transitionMutation = useMutation({
    mutationFn: ({ season, status }: { season: Season; status: SeasonStatus }) =>
      transitionSeason(season.id, status),
    onSuccess: async () => {
      setTransitionError(null)
      await queryClient.invalidateQueries({ queryKey: queryKeys.seasons.all })
    },
    onError: (error: unknown, variables) => setTransitionError({
      seasonId: variables.season.id,
      message: seasonErrorMessage(error),
    }),
  })
  const voterRuleMutation = useMutation({
    mutationFn: ({ season, required }: { season: Season; required: boolean }) => updateSeasonVoterRule(season.id, required),
    onSuccess: async () => {
      setTransitionError(null)
      await Promise.all([queryKeys.seasons.all, queryKeys.rosters.all, queryKeys.voterStatus.all]
        .map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    },
    onError: (error: unknown, variables) => setTransitionError({ seasonId: variables.season.id, message: seasonErrorMessage(error) }),
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    const payload: CreateSeasonPayload = {
      name: name.trim(),
      year: Number(year),
      voter_required: voterRequired,
      registration_start_date: registrationStartDate || null,
      registration_end_date: registrationEndDate || null,
      start_date: startDate || null,
      end_date: endDate || null,
    }
    createSeasonMutation.mutate(payload)
  }

  return {
    name, setName, year, setYear, voterRequired, setVoterRequired,
    registrationStartDate, setRegistrationStartDate, registrationEndDate, setRegistrationEndDate,
    startDate, setStartDate, endDate, setEndDate, formError, transitionError, setTransitionError,
    filters, setFilters, seasonsQuery, createSeasonMutation, transitionMutation, voterRuleMutation, handleSubmit,
  }
}
