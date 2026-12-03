import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

function BookCard({ book }) {
  const { readingList, dispatch } = useReadingList()
  const available = book.availableCopies > 0
  const inList = readingList.some((b) => b.id === book.id)

  const toggleList = () => {
    if (inList) {
      dispatch({ type: 'REMOVE_BOOK', payload: book.id })
    } else {
      dispatch({ type: 'ADD_BOOK', payload: book })
    }
  }

  return (
    <div className="book-card">
      <Link to={`/books/${book.id}`} className="book-card-link">
        <h3>{book.title}</h3>
        <p className="author">by {book.author}</p>
        <p className="genre">{book.genre?.name}</p>
        <p className={available ? 'available' : 'unavailable'}>
          {available ? `${book.availableCopies} available` : 'Unavailable'}
        </p>
      </Link>
      <button type="button" className="list-button" onClick={toggleList}>
        {inList ? 'Remove from reading list' : 'Add to reading list'}
      </button>
    </div>
  )
}

export default BookCard