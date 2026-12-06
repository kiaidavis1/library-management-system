import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'
import { getUser } from '../api.js'

function Navbar() {
  const { readingList } = useReadingList()
  const navigate = useNavigate()
  useLocation() // re-render on navigation so login state stays current
  const token = localStorage.getItem('token')
  const user = getUser()

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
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
        {token && <Link to="/my-requests">My requests</Link>}
        {token && <Link to="/study-circles">Study circles</Link>}
        {user?.role === 'LIBRARIAN' && (
          <>
            <Link to="/admin/books">Admin: Books</Link>
            <Link to="/admin/borrow-requests">Admin: Requests</Link>
            <Link to="/admin/bookings">Admin: Bookings</Link>
          </>
        )}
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