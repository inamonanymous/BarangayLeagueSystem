import { type GameStatisticsInput, type StatisticType } from '../../shared/api/statistics'

function statisticCents(raw: string | undefined, isScoring: boolean): bigint | null {
  const match = raw?.trim().match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i)
  if (!match) return null
  const fraction = match[3] ?? match[4] ?? ''
  let digits = `${match[2] ?? ''}${fraction}`.replace(/^0+/, '')
  if (!digits) return 0n
  if (isScoring && match[1] === '-') return null
  const exponent = Number(match[5] ?? '0')
  if (!Number.isSafeInteger(exponent)) return null
  const shift = exponent - fraction.length + 2
  if (shift < 0) {
    const excess = -shift
    if (excess > digits.length || !digits.endsWith('0'.repeat(excess))) return null
    digits = digits.slice(0, -excess)
  } else {
    if (digits.length + shift > 10) return null
    digits += '0'.repeat(shift)
  }
  const cents = BigInt(digits || '0')
  if (cents > 9999999999n) return null
  return match[1] === '-' ? -cents : cents
}

export default function PlayerTotalsRow({ players, types }: {
  players: GameStatisticsInput['teams'][number]['players']
  types: StatisticType[]
}) {
  return <tfoot><tr>
    <th scope="row" colSpan={3}>Team totals</th>
    {types.map((stat) => {
      let total = 0n
      let count = 0
      let incomplete = false
      for (const player of players) {
        if (player.status === null) {
          incomplete = true
        } else if (player.status === 'PLAYED') {
          const cents = statisticCents(player.values[String(stat.id)], stat.is_scoring)
          if (cents === null) {
            incomplete = true
          } else {
            total += cents
            count += 1
          }
        }
      }
      const absolute = total < 0n ? -total : total
      const fraction = (absolute % 100n).toString().padStart(2, '0').replace(/0+$/, '')
      const formatted = `${total < 0n ? '-' : ''}${absolute / 100n}${fraction ? `.${fraction}` : ''}`
      return <td key={stat.id}>{count ? formatted : '—'}{incomplete ? ' (partial)' : ''}</td>
    })}
  </tr></tfoot>
}

