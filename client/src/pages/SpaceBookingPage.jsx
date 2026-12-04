import { useState } from 'react'

const SPACES = [
  { id: '1', name: 'Room A (4 seats)' },
  { id: '2', name: 'Room B (6 seats)' },
  { id: '3', name: 'Quiet Pod (1 seat)' },
]

function SpaceBookingPage() {
  const [form, setForm] = useState({
    spaceId: '',
    date: '',
    startTime: '',
    endTime: '',
  })
  const [error, setError] = useState(null)
  const [confirmation, setConfirmation] = useState(null)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setConfirmation(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError(null)

    if (form.endTime <= form.startTime) {
      setError('End time must be after the start time.')
      return
    }

    // The real request to the API arrives next week.
    const space = SPACES.find((s) => s.id === form.spaceId)
    setConfirmation(
      `Booking request ready: ${space.name} on ${form.date}, ${form.startTime} to ${form.endTime}.`,
    )
  }

  return (
    <main className="container">
      <h1>Book a study space</h1>
      <form className="auth-form" onSubmit={handleSubmit}>
        <select
          name="spaceId"
          value={form.spaceId}
          onChange={handleChange}
          required
        >
          <option value="">Select a study space</option>
          {SPACES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          name="date"
          value={form.date}
          onChange={handleChange}
          required
        />
        <input
          type="time"
          name="startTime"
          value={form.startTime}
          onChange={handleChange}
          required
        />
        <input
          type="time"
          name="endTime"
          value={form.endTime}
          onChange={handleChange}
          required
        />
        {error && <p className="error">{error}</p>}
        {confirmation && <p className="available">{confirmation}</p>}
        <button type="submit" className="list-button">
          Request Booking
        </button>
      </form>
    </main>
  )
}

export default SpaceBookingPage