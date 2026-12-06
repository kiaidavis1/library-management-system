import { useEffect, useState } from 'react'
import api, { errorMessage } from '../../api.js'

function AdminBookings() {
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState(null)

  const load = () =>
    api
      .get('/admin/bookings')
      .then((res) => setBookings(res.data))
      .catch((err) => setError(errorMessage(err, 'Could not load bookings')))

  useEffect(() => {
    load()
  }, [])

  const cancel = async (id) => {
    try {
      await api.patch(`/admin/bookings/${id}/cancel`)
      load()
    } catch (err) {
      setError(errorMessage(err, 'Cancel failed'))
    }
  }

  return (
    <main className="container">
      <h1>All bookings</h1>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Patron</th><th>Space</th><th>Date</th><th>Time</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id}>
                <td>{b.user.name}</td>
                <td>{b.space.name}</td>
                <td>{b.date}</td>
                <td>{b.startTime} to {b.endTime}</td>
                <td>{b.status}</td>
                <td>
                  {b.status === 'CONFIRMED' && (
                    <button type="button" className="list-button" onClick={() => cancel(b.id)}>
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}

export default AdminBookings