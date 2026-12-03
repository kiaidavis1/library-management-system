import { useEffect, useState } from 'react'
import axios from 'axios'
import BookCard from './BookCard.jsx'

function BookGrid({ genreId, search }) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)

    axios
      .get(`${import.meta.env.VITE_API_URL}/books`, {
        params: {
          genreId: genreId || undefined,
          search: search || undefined,
          limit: 100,
        },
      })
      .then((res) => {
        if (!ignore) setBooks(res.data.data)
      })
      .catch(() => {
        if (!ignore) setError('Could not load books. Please try again.')
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [genreId, search])

  if (loading) return <p>Loading books...</p>
  if (error) return <p className="error">{error}</p>
  if (books.length === 0) return <p>No books found.</p>

  return (
    <div className="book-grid">
      {books.map((b) => (
        <BookCard key={b.id} book={b} />
      ))}
    </div>
  )
}

export default BookGrid