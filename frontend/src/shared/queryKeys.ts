export const queryKeys = {
  seasons: {
    all: ['seasons'] as const,
    configuration: (seasonId: number) => ['seasons', seasonId, 'configuration'] as const,
    playerStatsConfiguration: (seasonId: number | null) => ['season-configuration', seasonId] as const,
  },
  players: {
    all: ['players'] as const,
    list: (includeArchived: boolean) => ['players', includeArchived] as const,
    available: ['players', 'available'] as const,
    availableForTeam: (teamId: number) => ['players', 'available', 'team', teamId] as const,
    availableForDivision: (divisionId: number) => ['players', 'available', 'division', divisionId] as const,
    voterIds: (playerId: number) => ['player-voter-ids', playerId] as const,
    stats: (playerId: number, seasonId: number | null, sportId: number | null) =>
      ['player-stats', playerId, seasonId, sportId] as const,
  },
  voterStatus: {
    all: ['voter-status'] as const,
    player: (teamId: number, playerId: string) => ['voter-status', teamId, playerId] as const,
  },
  rosters: {
    all: ['team-roster'] as const,
    team: (teamId: number) => ['team-roster', teamId] as const,
  },
  teams: {
    all: ['season-teams'] as const,
    division: (divisionId: number) => ['season-teams', divisionId] as const,
  },
  games: {
    all: ['division-games'] as const,
    division: (divisionId: number) => ['division-games', divisionId] as const,
  },
  standings: {
    all: ['division-standings'] as const,
    division: (divisionId: number) => ['division-standings', divisionId] as const,
  },
  sportStatistics: {
    all: ['sport-statistics-configuration'] as const,
    sport: (sportId: number) => ['sport-statistics-configuration', sportId] as const,
    playerStatsConfiguration: (sportId: number | null) => ['statistic-configuration', sportId] as const,
  },
  gameStatistics: {
    all: ['game-statistics'] as const,
    game: (gameId: number) => ['game-statistics', gameId] as const,
  },
}
