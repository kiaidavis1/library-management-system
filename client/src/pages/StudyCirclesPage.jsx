import { useEffect, useState } from 'react'
import api, { errorMessage } from '../api.js'

function StudyCirclesPage() {
  const [circles, setCircles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const load = () =>
    api
      .get('/study-circles')
      .then((res) => setCircles(res.data))
      .catch((err) => setError(errorMessage(err, 'Could not load study circles')))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
  }, [])

  const act = async (id, method) => {
    setNotice(null)
    try {
      await api({ method, url: `/study-circles/${id}/join` })
      setNotice({ ok: true, text: method === 'post' ? 'You joined the circle.' : 'You left the circle.' })
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err, 'Something went wrong') })
    }
    load() // always refresh, so a full circle shows as full
  }

  return (
    <main className="container">
      <h1>Study circles</h1>
      <p className="author">
        Join a session hosted by another student, or open your own when you{' '}
        <a href="/book-space">book a space</a>.
      </p>

      {notice && <p className={notice.ok ? 'available' : 'error'}>{notice.text}</p>}
      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && circles.length === 0 && <p>No open circles right now.</p>}

      <div className="book-grid">
        {circles.map((c) => (
          <div key={c.id} className="book-card">
            <h3>{c.topic}</h3>
            <p className="author">Hosted by {c.host}</p>
            <p className="genre">
              {c.space} · {c.date}
              <br />
              {c.startTime} to {c.endTime}
            </p>
            <p className={c.seatsLeft > 0 ? 'available' : 'unavailable'}>
              {c.seatsLeft > 0
                ? `${c.seatsLeft} of ${c.maxMembers} seats left`
                : 'Full'}
            </p>
            {c.isHost ? (
              <p className="author">You are hosting this circle</p>
            ) : c.joined ? (
              <button type="button" className="list-button" onClick={() => act(c.id, 'delete')}>
                Leave circle
              </button>
            ) : (
              <button
                type="button"
                className="list-button"
                disabled={c.seatsLeft <= 0}
                onClick={() => act(c.id, 'post')}
              >
                {c.seatsLeft <= 0 ? 'Full' : 'Join circle'}
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  )
}

export default StudyCirclesPage