import { Link } from 'react-router-dom'

function BookCard({ book }) {
  const available = book.availableCopies > 0

  return (
    <Link to={`/books/${book.id}`} className="book-card">
      <h3>{book.title}</h3>
      <p className="author">by {book.author}</p>
      <p className="genre">{book.genre?.name}</p>
      <p className={available ? 'available' : 'unavailable'}>
        {available ? `${book.availableCopies} available` : 'Unavailable'}
      </p>
    </Link>
  )
}

export default BookCard