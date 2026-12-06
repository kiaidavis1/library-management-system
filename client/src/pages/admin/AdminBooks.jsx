import { useEffect, useState } from 'react'
import api, { errorMessage } from '../../api.js'

const EMPTY = { title: '', author: '', isbn: '', totalCopies: 1, genreId: '' }

function AdminBooks() {
  const [books, setBooks] = useState([])
  const [genres, setGenres] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null)

  const load = () =>
    api.get('/books', { params: { limit: 100 } }).then((res) => setBooks(res.data.data))

  useEffect(() => {
    load()
    api.get('/genres').then((res) => setGenres(res.data))
  }, [])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    try {
      await api.post('/books', {
        ...form,
        totalCopies: Number(form.totalCopies),
        genreId: Number(form.genreId),
      })
      setForm(EMPTY)
      load()
    } catch (err) {
      setError(errorMessage(err, 'Could not add book'))
    }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this book?')) return
    setError(null)
    try {
      await api.delete(`/books/${id}`)
      load()
    } catch (err) {
      setError(errorMessage(err, 'Could not delete book (it may have borrow history)'))
    }
  }

  return (
    <main className="container">
      <h1>Manage books</h1>
      <form className="auth-form" onSubmit={handleSubmit}>
        <input name="title" placeholder="Title" value={form.title} onChange={handleChange} required />
        <input name="author" placeholder="Author" value={form.author} onChange={handleChange} required />
        <input name="isbn" placeholder="ISBN" value={form.isbn} onChange={handleChange} required />
        <input type="number" min="1" name="totalCopies" value={form.totalCopies} onChange={handleChange} required />
        <select name="genreId" value={form.genreId} onChange={handleChange} required>
          <option value="">Select genre</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="list-button">Add book</button>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Title</th><th>Author</th><th>Copies</th><th></th></tr>
          </thead>
          <tbody>
            {books.map((b) => (
              <tr key={b.id}>
                <td>{b.title}</td>
                <td>{b.author}</td>
                <td>{b.availableCopies}/{b.totalCopies}</td>
                <td>
                  <button type="button" className="list-button" onClick={() => remove(b.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}

export default AdminBooks