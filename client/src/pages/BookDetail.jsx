import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'

function BookDetail() {
  const { id } = useParams()
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    axios
      .get(`${import.meta.env.VITE_API_URL}/books/${id}`)
      .then((res) => {
        if (!ignore) setBook(res.data)
      })
      .catch((err) => {
        if (ignore) return
        if (err.response?.status === 404) {
          setError('This book was not found.')
        } else {
          setError('Could not load this book. Please try again.')
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [id])

  return (
    <main className="container">
      <Link to="/" className="back-link">
        ← Back to catalog
      </Link>

      {loading && <p>Loading book...</p>}
      {error && <p className="error">{error}</p>}

      {book && (
        <article className="book-detail">
          <h1>{book.title}</h1>
          <p className="author">by {book.author}</p>
          <dl>
            <dt>Genre</dt>
            <dd>{book.genre?.name}</dd>
            <dt>ISBN</dt>
            <dd>{book.isbn}</dd>
            <dt>Copies available</dt>
            <dd>
              {book.availableCopies} of {book.totalCopies}
            </dd>
          </dl>
        </article>
      )}
    </main>
  )
}

export default BookDetail