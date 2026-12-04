import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

function ReadingListPage() {
  const { readingList, dispatch } = useReadingList()

  return (
    <main className="container">
      <h1>My Reading List</h1>

      {readingList.length === 0 ? (
        <p>
          Your reading list is empty. <Link to="/">Browse the catalog</Link>
        </p>
      ) : (
        <>
          <button
            type="button"
            className="list-button"
            onClick={() => dispatch({ type: 'CLEAR_LIST' })}
          >
            Clear list
          </button>

          <ul className="reading-list">
            {readingList.map((book) => (
              <li key={book.id} className="reading-list-item">
                <div>
                  <Link to={`/books/${book.id}`}>{book.title}</Link>
                  <span className="author"> by {book.author}</span>
                </div>
                <button
                  type="button"
                  className="list-button"
                  onClick={() =>
                    dispatch({ type: 'REMOVE_BOOK', payload: book.id })
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

export default ReadingListPage