import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import ExamList from './pages/ExamList'
import ExamSession from './pages/ExamSession'
import TeacherDashboard from './pages/TeacherDashboard'
import ProctorReport from './pages/ProctorReport'
import Leaderboard from './pages/Leaderboard'
import Results from './pages/Results'
import PreAuth from './pages/PreAuth'
import AiChat from './pages/AiChat'
import AiAdmin from './pages/AiAdmin'
import TeacherLogin from './pages/TeacherLogin'

function App() {
  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/teacher/login" element={<TeacherLogin />} />
          <Route path="/exams" element={<ExamList />} />
          <Route path="/exam/:id" element={<ExamSession />} />
          <Route path="/exam/:id/leaderboard" element={<Leaderboard />} />
          <Route path="/exam/:id/results" element={<Results />} />
          <Route path="/preauth" element={<PreAuth />} />
          <Route path="/ai/chat" element={<AiChat />} />
          <Route path="/ai/admin" element={<AiAdmin />} />
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/report/:examId/:studentId" element={<ProctorReport />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App
