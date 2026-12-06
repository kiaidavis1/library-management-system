import ProtectedRoute from './components/ProtectedRoute.jsx'
import SpaceBookingPage from './pages/SpaceBookingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import { Routes, Route } from 'react-router-dom'
import { ReadingListProvider } from './context/ReadingListContext.jsx'
import Navbar from './components/Navbar.jsx'
import HomePage from './pages/HomePage.jsx'
import BookDetail from './pages/BookDetail.jsx'
import ReadingListPage from './pages/ReadingListPage.jsx'
import StudyCirclesPage from './pages/StudyCirclesPage.jsx'

function App() {
  return (
    <ReadingListProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="/reading-list" element={<ReadingListPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/study-circles" element={<ProtectedRoute><StudyCirclesPage /></ProtectedRoute>} />
        <Route
  path="/book-space"
  element={
    <ProtectedRoute>
      <SpaceBookingPage />
    </ProtectedRoute>
  }
/>
      </Routes>
    </ReadingListProvider>
  )
}

export default App