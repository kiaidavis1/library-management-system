import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

function Navbar() {
  const { readingList } = useReadingList()
  const navigate = useNavigate()
  useLocation() // re-renders the navbar on every page change so login state stays current
  const token = localStorage.getItem('token')

  const logout = () => {
    localStorage.removeItem('token')
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        Library
      </Link>
      <div className="nav-links">
        <Link to="/reading-list">Reading list ({readingList.length})</Link>
        <Link to="/book-space">Book a space</Link>
        {token ? (
          <button type="button" className="logout-button" onClick={logout}>
            Log out
          </button>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  )
}

export default Navbar