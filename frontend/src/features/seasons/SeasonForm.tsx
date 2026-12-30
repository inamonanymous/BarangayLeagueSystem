import type { useSeasons } from './useSeasons'

function SeasonForm({ model }: { model: ReturnType<typeof useSeasons> }) {
  const {
    name, setName, year, setYear, voterRequired, setVoterRequired,
    registrationStartDate, setRegistrationStartDate, registrationEndDate, setRegistrationEndDate,
    startDate, setStartDate, endDate, setEndDate, formError, createSeasonMutation, handleSubmit,
  } = model
  return (
        <section style={{ maxWidth: '720px', background: 'white', padding: '1.25rem', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
          <h3 style={{ margin: '0 0 1rem' }}>Create season</h3>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
            <label style={{ display: 'grid', gap: '0.35rem' }}>
              Season name
              <input required minLength={1} maxLength={150} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label style={{ display: 'grid', gap: '0.35rem' }}>
              Year
              <input required type="number" min="1" step="1" value={year} onChange={(event) => setYear(event.target.value)} />
            </label>
            <label>
              <input type="checkbox" checked={voterRequired} onChange={(event) => setVoterRequired(event.target.checked)} />
              Require voter verification for adults
            </label>
            <label style={{ display: 'grid', gap: '0.35rem' }}>
              Registration starts
              <input type="date" value={registrationStartDate} onChange={(event) => setRegistrationStartDate(event.target.value)} />
            </label>
            <label style={{ display: 'grid', gap: '0.35rem' }}>
              Registration ends
              <input type="date" value={registrationEndDate} onChange={(event) => setRegistrationEndDate(event.target.value)} />
            </label>
            <label style={{ display: 'grid', gap: '0.35rem' }}>
              Competition starts
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </label>
            <label style={{ display: 'grid', gap: '0.35rem' }}>
              Competition ends
              <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </label>
            <div style={{ display: 'flex', alignItems: 'end' }}>
              <button type="submit" disabled={createSeasonMutation.isPending}>
                {createSeasonMutation.isPending ? 'Creating...' : 'Create season'}
              </button>
            </div>
          </form>
          {formError ? <p role="alert" style={{ color: '#b91c1c' }}>{formError}</p> : null}
          {createSeasonMutation.isSuccess ? <p role="status" style={{ color: '#0f766e' }}>Season created.</p> : null}
        </section>
  )
}

export default SeasonForm
