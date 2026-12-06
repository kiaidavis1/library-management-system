import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api.js'

function MyRequestsPage() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .get('/borrow-requests/mine')
      .then((res) => setRequests(res.data))
      .catch((err) => setError(errorMessage(err, 'Could not load requests')))
      .finally(() => setLoading(false))
  }, [])

  const fmt = (d) => (d ? new Date(d).toLocaleDateString() : '-')

  return (
    <main className="container">
      <h1>My borrow requests</h1>
      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && requests.length === 0 && <p>No requests yet.</p>}
      {requests.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Due</th>
                <th>Fine (KES)</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.bookTitle}
                    <br />
                    <span className="author">{r.bookAuthor}</span>
                  </td>
                  <td>{r.status}</td>
                  <td>{fmt(r.requestDate)}</td>
                  <td>{fmt(r.dueDate)}</td>
                  <td>{r.fineAmount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default MyRequestsPage