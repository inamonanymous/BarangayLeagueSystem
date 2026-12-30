import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getPlayers } from '../../shared/api/players'
import { getSeasons, getSeasonConfiguration } from '../../shared/api/seasons'
import { getPlayerSeasonStats, getStatisticConfiguration } from '../../shared/api/statistics'
import { queryKeys } from '../../shared/queryKeys'

export function usePlayerStats(playerId: number) {
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null)
  const [selectedSeasonSportId, setSelectedSeasonSportId] = useState<number | null>(null)
  const playersQuery = useQuery({ queryKey: queryKeys.players.all, queryFn: () => getPlayers() })
  const seasonsQuery = useQuery({ queryKey: queryKeys.seasons.all, queryFn: getSeasons })

  useEffect(() => {
    if (seasonsQuery.data && selectedSeasonId === null && seasonsQuery.data.length > 0) {
      setSelectedSeasonId(seasonsQuery.data[0].id)
    }
  }, [seasonsQuery.data, selectedSeasonId])

  const seasonConfigQuery = useQuery({
    queryKey: queryKeys.seasons.playerStatsConfiguration(selectedSeasonId),
    queryFn: () => selectedSeasonId ? getSeasonConfiguration(selectedSeasonId) : null,
    enabled: selectedSeasonId !== null,
  })

  useEffect(() => {
    if (seasonConfigQuery.data?.sports && selectedSeasonSportId === null && seasonConfigQuery.data.sports.length > 0) {
      setSelectedSeasonSportId(seasonConfigQuery.data.sports[0].id)
    }
  }, [seasonConfigQuery.data?.sports, selectedSeasonSportId])

  const statisticConfigQuery = useQuery({
    queryKey: queryKeys.sportStatistics.playerStatsConfiguration(selectedSeasonSportId),
    queryFn: () => selectedSeasonSportId ? getStatisticConfiguration(selectedSeasonSportId) : null,
    enabled: selectedSeasonSportId !== null,
  })
  const playerStatsQuery = useQuery({
    queryKey: queryKeys.players.stats(playerId, selectedSeasonId, selectedSeasonSportId),
    queryFn: () => playerId && selectedSeasonId && selectedSeasonSportId
      ? getPlayerSeasonStats(playerId, selectedSeasonId, selectedSeasonSportId)
      : null,
    enabled: playerId > 0 && selectedSeasonId !== null && selectedSeasonSportId !== null,
  })

  return {
    selectedSeasonId, setSelectedSeasonId, selectedSeasonSportId, setSelectedSeasonSportId,
    playersQuery, seasonsQuery, seasonConfigQuery, statisticConfigQuery, playerStatsQuery,
  }
}
