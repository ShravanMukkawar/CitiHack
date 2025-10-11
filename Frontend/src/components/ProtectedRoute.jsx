import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ allowRoles }) {
  const { user, role, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (allowRoles && allowRoles.length > 0 && !allowRoles.includes(role)) {
    // If logged in but role not allowed, send to default dashboard based on role
    const redirect = role === 'student' ? '/student' : role === 'company' ? '/company' : role === 'university' ? '/university' : '/login'
    return <Navigate to={redirect} replace />
  }

  return <Outlet />
}



