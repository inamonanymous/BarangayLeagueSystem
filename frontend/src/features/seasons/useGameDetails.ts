import { useQuery } from '@tanstack/react-query'
import { divisionGamesOptions, divisionTeamsOptions, seasonConfigurationOptions, seasonDataStaleTime } from './queryOptions'

export function useGameDetails(seasonId: number, divisionId: number, validIds: boolean) {
  const configuration = useQuery({
    ...seasonConfigurationOptions(seasonId),
    enabled: validIds,
    staleTime: seasonDataStaleTime,
  })
  const sport = configuration.data?.sports.find((item) => item.divisions.some((division) => division.id === divisionId))
  const division = sport?.divisions.find((item) => item.id === divisionId)
  const games = useQuery({
    ...divisionGamesOptions(divisionId),
    enabled: Boolean(sport),
    staleTime: seasonDataStaleTime,
  })
  const teams = useQuery({
    ...divisionTeamsOptions(divisionId),
    enabled: Boolean(sport),
    staleTime: seasonDataStaleTime,
  })
  return { configuration, sport, division, games, teams }
}
