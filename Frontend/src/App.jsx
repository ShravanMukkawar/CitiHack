import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Student from './pages/dashboards/Student'
import Company from './pages/dashboards/Company'
import University from './pages/dashboards/University'
import RecruitmentAnalysis from './pages/dashboards/RecruitmentAnalysis'
import JobAnalytics from './pages/dashboards/JobAnalytics'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Landing />} />
          </Route>

          <Route element={<ProtectedRoute allowRoles={["student"]} />}>
            <Route path="/student" element={<Student />} />
          </Route>

          <Route element={<ProtectedRoute allowRoles={["company"]} />}>
            <Route path="/company/*" element={<Company />} />
            <Route path="/recruitment-analysis/job/:jobId" element={<RecruitmentAnalysis />} />
            <Route path="/job-analytics" element={<JobAnalytics />} />
          </Route>

          <Route element={<ProtectedRoute allowRoles={["university"]} />}>
            <Route path="/university" element={<University />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}


