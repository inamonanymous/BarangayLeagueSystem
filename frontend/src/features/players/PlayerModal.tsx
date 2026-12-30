import { useEffect, useRef } from 'react'
import { type Player } from '../../shared/api/players'
import { playerErrorMessage, usePlayerProfile, usePlayerVoterIds } from './usePlayers'

function VoterIds({ player, onSavingChange }: { player: Player; onSavingChange: (saving: boolean) => void }) {
  const { year, setYear, number, setNumber, error, query, save } = usePlayerVoterIds(player, onSavingChange)
  return <section className="player-modal__voters">
    <h3>Voter IDs</h3>
    <p>IDs are used for seasons with the same year. Changing an ID requires verification again.</p>
    <p>Voter IDs are saved separately from profile changes.</p>
    {query.isPending ? <p>Loading voter IDs...</p> : null}
    {query.isError ? <p role="alert">{playerErrorMessage(query.error)}</p> : null}
    {query.data ? query.data.length ? <ul>{query.data.map((entry) => <li key={entry.year}>{entry.year}: {entry.voter_number}</li>)}</ul> : <p>No voter IDs recorded.</p> : null}
    {!player.is_archived ? <form className="player-modal__voter-form" onChange={() => { if (save.isSuccess) save.reset() }}
      onSubmit={(event) => { event.preventDefault(); save.mutate() }}>
      <label>Season year <input required type="number" min="1" max="2147483647" step="1" value={year} onChange={(event) => setYear(event.target.value)} /></label>
      <label>Voter ID <input required maxLength={100} value={number} onChange={(event) => setNumber(event.target.value)} /></label>
      <button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save voter ID'}</button>
    </form> : null}
    {save.isSuccess && !error ? <p role="status">Voter ID saved.</p> : null}
    {error ? <p role="alert">{error}</p> : null}
  </section>
}

function PlayerModal({ player, onClose, refreshPlayers, mode }: {
  player: Player
  onClose: () => void
  mode: 'view' | 'edit'
  refreshPlayers: (includeRosters?: boolean) => Promise<unknown>
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const readOnly = player.is_archived || mode === 'view'
  const { draft, setDraft, voterSaving, setVoterSaving, update } = usePlayerProfile(player, refreshPlayers)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => { if (dialog?.open) dialog.close() }
  }, [])

  const busy = update.isPending || voterSaving
  return <dialog ref={dialogRef} className="player-modal" aria-labelledby="player-modal-title"
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}>
    <p>{mode === 'view' ? 'Viewing player details' : 'Editing player profile'}</p>
    <div className="player-modal__header">
      <h2 id="player-modal-title">
        {readOnly ? 'Player details' : 'Edit player'}: {player.first_name} {player.last_name}
      </h2>
      <button type="button" disabled={busy} onClick={onClose} aria-label="Close player details">Close</button>
    </div>
    {player.is_archived ? <p>This player is archived. Restore the profile to edit it or change voter IDs.</p> : null}
    <form className="player-modal__form" onChange={() => { if (update.isSuccess) update.reset() }}
      onSubmit={(event) => { event.preventDefault(); update.mutate() }}>
      <label>First name
        <input required maxLength={100} disabled={readOnly} value={draft.first_name} onChange={(event) => setDraft({ ...draft, first_name: event.target.value })} />
      </label>
      <label>Middle name
        <input maxLength={100} disabled={readOnly} value={draft.middle_name ?? ''} onChange={(event) => setDraft({ ...draft, middle_name: event.target.value || null })} />
      </label>
      <label>Last name
        <input required maxLength={100} disabled={readOnly} value={draft.last_name} onChange={(event) => setDraft({ ...draft, last_name: event.target.value })} />
      </label>
      <label>Birthdate
        <input required type="date" disabled={readOnly} value={draft.birthdate} onChange={(event) => setDraft({ ...draft, birthdate: event.target.value })} />
      </label>
      <label>Gender
        <select required disabled={readOnly} value={draft.gender} onChange={(event) => setDraft({ ...draft, gender: event.target.value })}>
          <option value="">Select gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="player-modal__address">Address
        <input required maxLength={1000} disabled={readOnly} value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} />
      </label>
      {!readOnly ? (
        <button type="submit" disabled={busy}>
          {update.isPending ? 'Saving...' : 'Save profile'}
        </button>
      ) : null}
    </form>
    {update.isError ? <p role="alert">{playerErrorMessage(update.error)}</p> : null}
    {update.isSuccess ? <p role="status">Player profile saved.</p> : null}
    <VoterIds player={player} onSavingChange={setVoterSaving} />
  </dialog>
}

export default PlayerModal
