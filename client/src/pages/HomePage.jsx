import { useEffect, useState } from 'react'
import axios from 'axios'
import BookGrid from '../components/BookGrid.jsx'
import SearchBar from '../components/SearchBar.jsx'

function HomePage() {
  const [search, setSearch] = useState('')
  const [genreId, setGenreId] = useState('')
  const [genres, setGenres] = useState([])

  useEffect(() => {
    axios
      .get(`${import.meta.env.VITE_API_URL}/genres`)
      .then((res) => setGenres(res.data))
      .catch((err) => console.error(err))
  }, [])

  return (
    <main className="container">
      <h1>Library Catalog</h1>

      <div className="filters">
        <SearchBar onSearch={setSearch} />

        <select
          className="genre-select"
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
        >
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <BookGrid genreId={genreId} search={search} />
    </main>
  )
}

export default HomePage