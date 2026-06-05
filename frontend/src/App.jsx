import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Nav from './components/Nav.jsx'
import FeedbackButton from './components/FeedbackButton.jsx'
import Dashboard from './pages/Dashboard.jsx'
import LogToday from './pages/LogToday.jsx'
import ExerciseLog from './pages/ExerciseLog.jsx'
import Performance from './pages/Performance.jsx'
import IdeasLog      from './pages/IdeasLog.jsx'
import DailyInsights from './pages/DailyInsights.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Nav />
      <main>
        <Routes>
          <Route path="/"            element={<Dashboard />} />
          <Route path="/log"         element={<LogToday />} />
          <Route path="/exercise"    element={<ExerciseLog />} />
          <Route path="/performance" element={<Performance />} />
          <Route path="/ideas"       element={<IdeasLog />} />
          <Route path="/insights"    element={<DailyInsights />} />
          <Route path="*"            element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <FeedbackButton />
    </BrowserRouter>
  )
}
