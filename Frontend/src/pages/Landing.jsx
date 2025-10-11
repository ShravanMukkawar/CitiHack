import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import Signup from './Signup'

export default function Landing() {
  const { user, role, loading } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!user) {
    // Show the landing page with embedded signup when not authenticated
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-gray-900 mb-4">Welcome to CitiHack Platform</h1>
            <p className="text-xl text-gray-600 mb-8">Your gateway to talent, opportunities, and innovation</p>
          </div>
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <div className="bg-white rounded-xl shadow-lg p-8">
                <h3 className="text-2xl font-semibold mb-4">Why CitiHack?</h3>
                <ul className="text-gray-600 space-y-2">
                  <li>• Connect students with top companies</li>
                  <li>• Universities can manage verification & placements</li>
                  <li>• Companies can post jobs and view applications</li>
                </ul>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl shadow p-6 text-center">
                  <h4 className="font-semibold">Students</h4>
                  <p className="text-sm text-gray-500">Find internships & build your career</p>
                </div>
                <div className="bg-white rounded-xl shadow p-6 text-center">
                  <h4 className="font-semibold">Companies</h4>
                  <p className="text-sm text-gray-500">Hire quality talent</p>
                </div>
                <div className="bg-white rounded-xl shadow p-6 text-center">
                  <h4 className="font-semibold">Universities</h4>
                  <p className="text-sm text-gray-500">Verify & manage students</p>
                </div>
              </div>
            </div>

            <div>
              <Signup />
            </div>
          </div>
        </div>
      </div>
    )
  }

  const handleRoleNavigation = () => {
    switch (role) {
      case 'student':
        navigate('/student')
        break
      case 'company':
        navigate('/company')
        break
      case 'university':
        navigate('/university')
        break
      default:
        navigate('/login')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Welcome to CitiHack Platform
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Your gateway to talent, opportunities, and innovation
          </p>
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              Hello, {user.email}
            </h2>
            <p className="text-gray-600 mb-4">
              Role: <span className="font-semibold capitalize">{role}</span>
            </p>
            <button
              onClick={handleRoleNavigation}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              Go to Dashboard
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">For Students</h3>
            <p className="text-gray-600 mb-4">
              Discover internships, projects, and career opportunities
            </p>
            <ul className="text-sm text-gray-500 space-y-1">
              <li>• Find internships</li>
              <li>• Build your portfolio</li>
              <li>• Connect with companies</li>
            </ul>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">For Companies</h3>
            <p className="text-gray-600 mb-4">
              Find talented students and post opportunities
            </p>
            <ul className="text-sm text-gray-500 space-y-1">
              <li>• Post job openings</li>
              <li>• Find talent</li>
              <li>• Manage applications</li>
            </ul>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow">
            <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">For Universities</h3>
            <p className="text-gray-600 mb-4">
              Manage students and connect with industry partners
            </p>
            <ul className="text-sm text-gray-500 space-y-1">
              <li>• Track student progress</li>
              <li>• Industry partnerships</li>
              <li>• Career services</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
