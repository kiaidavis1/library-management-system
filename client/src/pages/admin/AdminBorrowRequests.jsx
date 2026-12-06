import { useEffect, useState } from 'react'
import api, { errorMessage } from '../../api.js'

const NEXT = {
  REQUESTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['BORROWED', 'CANCELLED'],
  BORROWED: ['RETURNED', 'OVERDUE'],
  OVERDUE: ['RETURNED'],
  RETURNED: [],
  CANCELLED: [],
}

function AdminBorrowRequests() {
  const [requests, setRequests] = useState([])
  const [error, setError] = useState(null)

  const load = () =>
    api
      .get('/admin/borrow-requests')
      .then((res) => setRequests(res.data))
      .catch((err) => setError(errorMessage(err, 'Could not load requests')))

  useEffect(() => {
    load()
  }, [])

  const move = async (id, status) => {
    setError(null)
    try {
      await api.patch(`/admin/borrow-requests/${id}`, { status })
      load()
    } catch (err) {
      setError(errorMessage(err, 'Update failed'))
    }
  }

  const fmt = (d) => (d ? new Date(d).toLocaleDateString() : '-')

  return (
    <main className="container">
      <h1>Borrow requests</h1>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Patron</th><th>Book</th><th>Status</th>
              <th>Due</th><th>Fine</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <td>{r.user.name}<br /><span className="author">{r.user.email}</span></td>
                <td>{r.bookTitle}</td>
                <td>{r.status}</td>
                <td>{fmt(r.dueDate)}</td>
                <td>{r.fineAmount}</td>
                <td className="row-actions">
                  {NEXT[r.status].map((s) => (
                    <button key={s} type="button" className="list-button" onClick={() => move(r.id, s)}>
                      {s}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}

export default AdminBorrowRequests