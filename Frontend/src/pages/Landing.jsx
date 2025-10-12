import { useAuth } from '../context/AuthContext'
import { Navigate, useNavigate } from 'react-router-dom'
import Navigation from '../components/Navigation'

export default function Landing() {
  const { user, role, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // If user is logged in, redirect to their role-specific page
  if (user) {
    switch (role) {
      case 'student':
        return <Navigate to="/student" replace />
      case 'company':
        return <Navigate to="/company" replace />
      case 'university':
        return <Navigate to="/university" replace />
      default:
        return <Navigate to="/login" replace />
    }
  }

  // Show the landing page for non-authenticated users
  const navigate = useNavigate()
  return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Navigation />
        <div className="container mx-auto px-4 py-16">
          {/* Hero Section */}
          <div className="text-center mb-16 pt-16">
            <h1 className="text-6xl font-bold text-gray-900 mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Welcome to Recruitify
            </h1>
            <p className="text-2xl text-gray-600 mb-8">Your gateway to talent, opportunities, and innovation</p>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => navigate('/signup')}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                Get Started
              </button>
              <button
                onClick={() => navigate('/login')}
                className="bg-white text-blue-600 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-gray-50 transition-all duration-200 border-2 border-blue-600"
              >
                Sign In
              </button>
            </div>
          </div>

          {/* Features Section */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="bg-white rounded-xl shadow-lg p-8 transform hover:scale-105 transition-transform duration-200">
              <div className="text-blue-600 text-4xl mb-4">👨‍🎓</div>
              <h3 className="text-2xl font-semibold mb-4">For Students</h3>
              <ul className="text-gray-600 space-y-2">
                <li>• Find internships and job opportunities</li>
                <li>• Build your professional profile</li>
                <li>• Track your applications</li>
                <li>• Get verified by your university</li>
              </ul>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 transform hover:scale-105 transition-transform duration-200">
              <div className="text-purple-600 text-4xl mb-4">🏢</div>
              <h3 className="text-2xl font-semibold mb-4">For Companies</h3>
              <ul className="text-gray-600 space-y-2">
                <li>• Post job opportunities</li>
                <li>• Find verified student talent</li>
                <li>• Manage applications efficiently</li>
                <li>• Connect with universities</li>
              </ul>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 transform hover:scale-105 transition-transform duration-200">
              <div className="text-indigo-600 text-4xl mb-4">🎓</div>
              <h3 className="text-2xl font-semibold mb-4">For Universities</h3>
              <ul className="text-gray-600 space-y-2">
                <li>• Verify student profiles</li>
                <li>• Track placement statistics</li>
                <li>• Manage campus recruitment</li>
                <li>• Support student success</li>
              </ul>
            </div>
          </div>

          {/* Why Choose Us Section */}
          <div className="bg-white rounded-xl shadow-lg p-12 mb-16">
            <h2 className="text-3xl font-bold text-center mb-12 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Why Choose Recruitify?
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="text-5xl mb-4">🔒</div>
                <h4 className="font-semibold mb-2">Verified Profiles</h4>
                <p className="text-gray-600">University-verified student credentials</p>
              </div>
              <div className="text-center">
                <div className="text-5xl mb-4">🤝</div>
                <h4 className="font-semibold mb-2">Direct Connections</h4>
                <p className="text-gray-600">Connect directly with employers</p>
              </div>
              <div className="text-center">
                <div className="text-5xl mb-4">📊</div>
                <h4 className="font-semibold mb-2">Smart Matching</h4>
                <p className="text-gray-600">AI-powered job matching</p>
              </div>
              <div className="text-center">
                <div className="text-5xl mb-4">📈</div>
                <h4 className="font-semibold mb-2">Track Progress</h4>
                <p className="text-gray-600">Real-time application tracking</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }
