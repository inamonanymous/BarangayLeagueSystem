import { getDivisionGames, getStandings } from '../../shared/api/games'
import { getSeasonConfiguration } from '../../shared/api/seasons'
import { getGameStatistics, getStatisticConfiguration } from '../../shared/api/statistics'
import { getTeamsForDivision } from '../../shared/api/teams'
import { queryKeys } from '../../shared/queryKeys'

export const seasonDataStaleTime = 60_000

// For team and roster data: reload only after a mutation invalidates it, "Refresh data", or a page reload.
export const cachedUntilChanged = { staleTime: Infinity, gcTime: Infinity }

export const seasonConfigurationOptions = (seasonId: number) => ({
  queryKey: queryKeys.seasons.configuration(seasonId),
  queryFn: () => getSeasonConfiguration(seasonId),
})

export const divisionGamesOptions = (divisionId: number) => ({
  queryKey: queryKeys.games.division(divisionId),
  queryFn: () => getDivisionGames(divisionId),
})

export const divisionTeamsOptions = (divisionId: number) => ({
  queryKey: queryKeys.teams.division(divisionId),
  queryFn: () => getTeamsForDivision(divisionId),
})

export const divisionStandingsOptions = (divisionId: number) => ({
  queryKey: queryKeys.standings.division(divisionId),
  queryFn: () => getStandings(divisionId),
})

export const sportStatisticsOptions = (sportId: number) => ({
  queryKey: queryKeys.sportStatistics.sport(sportId),
  queryFn: () => getStatisticConfiguration(sportId),
})

export const gameStatisticsOptions = (gameId: number) => ({
  queryKey: queryKeys.gameStatistics.game(gameId),
  queryFn: () => getGameStatistics(gameId),
})
