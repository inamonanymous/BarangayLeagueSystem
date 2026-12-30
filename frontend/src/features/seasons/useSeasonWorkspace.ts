import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { queryKeys } from '../../shared/queryKeys'
import { seasonConfigurationOptions, seasonDataStaleTime } from './queryOptions'

export function errorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Could not load season data.', { useErrorMessage: true })
}

export function useSeasonWorkspace(seasonId: number, validId: boolean) {
  const queryClient = useQueryClient()
  const [refreshing, setRefreshing] = useState(false)
  const [refreshStatus, setRefreshStatus] = useState('')
  const queryKey = queryKeys.seasons.configuration(seasonId)
  const query = useQuery({
    ...seasonConfigurationOptions(seasonId),
    enabled: validId,
    staleTime: seasonDataStaleTime,
  })

  async function refreshData() {
    setRefreshing(true)
    setRefreshStatus('')
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }, { throwOnError: true }),
        ...[queryKeys.teams.all, queryKeys.rosters.all, queryKeys.players.available, queryKeys.voterStatus.all, queryKeys.games.all, queryKeys.standings.all, queryKeys.sportStatistics.all, queryKeys.gameStatistics.all]
          .map((key) => queryClient.invalidateQueries({ queryKey: key }, { throwOnError: true })),
      ])
      setRefreshStatus('Data refreshed.')
    } catch (error) {
      setRefreshStatus(`Refresh failed: ${errorMessage(error)}`)
    } finally {
      setRefreshing(false)
    }
  }

  return { query, refreshing, refreshStatus, refreshData }
}
