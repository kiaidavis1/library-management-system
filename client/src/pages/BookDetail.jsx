import { useParams } from 'react-router-dom'

function BookDetail() {
  const { id } = useParams()
  return <h1>Book detail for id {id}</h1>
}

export default BookDetail