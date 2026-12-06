import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api.js'

function SpaceBookingPage() {
  const [spaces, setSpaces] = useState([])
  const [mine, setMine] = useState([])
  const [form, setForm] = useState({
    spaceId: '',
    date: '',
    startTime: '',
    endTime: '',
  })
  const [error, setError] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadMine = () =>
    api
      .get('/bookings/mine')
      .then((res) => setMine(res.data))
      .catch(() => {})

  useEffect(() => {
    api.get('/spaces').then((res) => setSpaces(res.data)).catch(() => {})
    loadMine()
  }, [])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setConfirmation(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setConfirmation(null)

    if (form.endTime <= form.startTime) {
      setError('End time must be after the start time.')
      return
    }

    setSubmitting(true)
    try {
      const res = await api.post('/bookings', {
        ...form,
        spaceId: Number(form.spaceId),
      })
      setConfirmation(
        `Booked ${res.data.space.name} on ${res.data.date}, ${res.data.startTime} to ${res.data.endTime}.`,
      )
      loadMine()
    } catch (err) {
      setError(errorMessage(err, 'Booking failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container">
      <h1>Book a study space</h1>
      <form className="auth-form" onSubmit={handleSubmit}>
        <select name="spaceId" value={form.spaceId} onChange={handleChange} required>
          <option value="">Select a study space</option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.capacity} seat{s.capacity > 1 ? 's' : ''})
            </option>
          ))}
        </select>
        <input type="date" name="date" value={form.date} onChange={handleChange} required />
        <input type="time" name="startTime" value={form.startTime} onChange={handleChange} required />
        <input type="time" name="endTime" value={form.endTime} onChange={handleChange} required />
        {error && <p className="error">{error}</p>}
        {confirmation && <p className="available">{confirmation}</p>}
        <button type="submit" className="list-button" disabled={submitting}>
          {submitting ? 'Booking...' : 'Book space'}
        </button>
      </form>

      <h2>My bookings</h2>
      {mine.length === 0 ? (
        <p>No bookings yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Space</th><th>Date</th><th>Time</th><th>Status</th></tr>
            </thead>
            <tbody>
              {mine.map((b) => (
                <tr key={b.id}>
                  <td>{b.space.name}</td>
                  <td>{b.date}</td>
                  <td>{b.startTime} to {b.endTime}</td>
                  <td>{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default SpaceBookingPage