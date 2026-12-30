import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '../../shared/api/errors'
import { saveStatisticConfiguration, type StatisticConfigurationInput } from '../../shared/api/statistics'
import { queryKeys } from '../../shared/queryKeys'
import { seasonDataStaleTime, sportStatisticsOptions } from './queryOptions'

export function useStatisticConfiguration(sportId: number, isActive: boolean) {
  const client = useQueryClient()
  const key = queryKeys.sportStatistics.sport(sportId)
  const query = useQuery({ ...sportStatisticsOptions(sportId), enabled: isActive, staleTime: seasonDataStaleTime })
  const [draft, setDraft] = useState<StatisticConfigurationInput | null>(null)
  const save = useMutation({
    mutationFn: (input: StatisticConfigurationInput) => saveStatisticConfiguration(sportId, input),
    onSuccess: async () => {
      setDraft(null)
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: queryKeys.gameStatistics.all }),
      ])
    },
  })
  const message = getApiErrorMessage(save.error, 'Could not save statistics configuration.')

  function updateStatistic(index: number, changes: Partial<StatisticConfigurationInput['types'][number]>) {
    setDraft((current) => current && {
      ...current,
      types: current.types.map((item, i) => i === index ? { ...item, ...changes } : item),
    })
  }

  return {
    query, draft, setDraft, save, message, updateStatistic,
  }
}
