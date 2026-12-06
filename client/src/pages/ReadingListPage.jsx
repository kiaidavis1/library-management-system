import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'
import api, { errorMessage } from '../api.js'

function ReadingListPage() {
  const { readingList, dispatch } = useReadingList()
  const navigate = useNavigate()
  const [messages, setMessages] = useState({})

  const requestBorrow = async (bookId) => {
    if (!localStorage.getItem('token')) {
      navigate('/login')
      return
    }
    try {
      await api.post('/borrow-requests', { bookId })
      setMessages((m) => ({ ...m, [bookId]: { ok: true, text: 'Requested!' } }))
    } catch (err) {
      setMessages((m) => ({
        ...m,
        [bookId]: { ok: false, text: errorMessage(err, 'Request failed') },
      }))
    }
  }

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
                  {messages[book.id] && (
                    <p className={messages[book.id].ok ? 'available' : 'error'}>
                      {messages[book.id].text}
                    </p>
                  )}
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="list-button"
                    onClick={() => requestBorrow(book.id)}
                  >
                    Request to borrow
                  </button>
                  <button
                    type="button"
                    className="list-button"
                    onClick={() =>
                      dispatch({ type: 'REMOVE_BOOK', payload: book.id })
                    }
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

export default ReadingListPage