import type { useGameResult } from './useGameResult'

type Model = ReturnType<typeof useGameResult>

export function GameScoreForm({ model, homeTeamName, awayTeamName }: { model: Model; homeTeamName: string; awayTeamName: string }) {
  const { home, setHome, away, setAway, setEditing, save, busy, conflict, discardAndReload } = model
  return (
    <form onSubmit={(event) => { event.preventDefault(); save.mutate() }}>
            <label>Home score ({homeTeamName}) <input required type="number" min="0" step="1" value={home} onChange={(event) => setHome(event.target.value)} /></label>
            <label>Away score ({awayTeamName}) <input required type="number" min="0" step="1" value={away} onChange={(event) => setAway(event.target.value)} /></label>
            <button type="submit" disabled={busy || conflict}>Save scores</button>
            <button type="button" onClick={() => setEditing(false)}>Cancel</button>
            {conflict ? <button type="button" disabled={busy} onClick={discardAndReload}>Discard my scores and load latest</button> : null}
          </form>
  )
}

export function GameReopenForm({ model }: { model: Model }) {
  const { reason, setReason, setReopening, reopen, busy } = model
  return (
    <form onSubmit={(event) => { event.preventDefault(); reopen.mutate() }}>
            <label>Reason for reopening <input required maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
            <button type="submit" disabled={busy}>Reopen result</button>
            <button type="button" onClick={() => setReopening(false)}>Cancel</button>
          </form>
  )
}
