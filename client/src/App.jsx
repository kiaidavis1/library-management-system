import { Routes, Route } from 'react-router-dom'
import { ReadingListProvider } from './context/ReadingListContext.jsx'
import Navbar from './components/Navbar.jsx'
import HomePage from './pages/HomePage.jsx'
import BookDetail from './pages/BookDetail.jsx'
import ReadingListPage from './pages/ReadingListPage.jsx'

function App() {
  return (
    <ReadingListProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
      </Routes>
    </ReadingListProvider>
  )
}

export default App