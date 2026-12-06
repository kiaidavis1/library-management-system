import { Navigate } from 'react-router-dom'
import { getUser } from '../api.js'

function AdminRoute({ children }) {
  const token = localStorage.getItem('token')
  const user = getUser()
  if (!token) return <Navigate to="/login" replace />
  if (user?.role !== 'LIBRARIAN') return <Navigate to="/" replace />
  return children
}

export default AdminRoute