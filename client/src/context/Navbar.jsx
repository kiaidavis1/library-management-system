import { Link } from 'react-router-dom'
import { useReadingList } from './ReadingListContext.jsx'

function Navbar() {
  const { readingList } = useReadingList()

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Library
      </Link>
      <div className="nav-links">
        <Link to="/reading-list">Reading list ({readingList.length})</Link>
      </div>
    </nav>
  )
}

export default Navbar