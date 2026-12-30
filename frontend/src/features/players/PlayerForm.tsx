import type { usePlayers } from './usePlayers'

function PlayerForm({ model }: { model: ReturnType<typeof usePlayers> }) {
  const {
    firstName, setFirstName, middleName, setMiddleName, lastName, setLastName,
    birthdate, setBirthdate, gender, setGender, address, setAddress,
    voterYear, setVoterYear, voterNumber, setVoterNumber, setError, createMutation,
  } = model
  return (
      <form onSubmit={(event) => { event.preventDefault(); setError(''); createMutation.mutate() }} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', maxWidth: '900px', padding: '1rem', background: 'white', border: '1px solid #d5d9de', borderRadius: '6px' }}>
        <h3 style={{ gridColumn: '1 / -1', margin: 0 }}>Add player</h3>
        <label style={{ display: 'grid', gap: '0.25rem' }}>First name
          <input required maxLength={100} value={firstName} onChange={(event) => setFirstName(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>Middle name
          <input maxLength={100} value={middleName} onChange={(event) => setMiddleName(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>Last name
          <input required maxLength={100} value={lastName} onChange={(event) => setLastName(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>Birthdate
          <input required type="date" value={birthdate} onChange={(event) => setBirthdate(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>Gender
          <select required value={gender} onChange={(event) => setGender(event.target.value)}>
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label style={{ display: 'grid', gap: '0.25rem', gridColumn: '1 / -1' }}>Address
          <input required maxLength={1000} value={address} onChange={(event) => setAddress(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>Voter ID (optional)
          <input maxLength={100} value={voterNumber} onChange={(event) => setVoterNumber(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>Voter ID season year
          <input type="number" min="1" max="2147483647" step="1" required={Boolean(voterNumber.trim())} value={voterYear} onChange={(event) => setVoterYear(event.target.value)} />
        </label>
        <button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Saving...' : 'Create player'}</button>
      </form>
  )
}

export default PlayerForm
