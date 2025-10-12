import { AlertTriangle, Award, BarChart3, Bell, Briefcase, Calendar, CheckCircle, ChevronDown, Clock, Code, DollarSign, Download, Eye, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, MapPin, Menu, Search, Target, TrendingUp, User, Users, X, XCircle, BookOpen, Star, Building, UserCheck, Send, Plus, Edit, Trash2 } from 'lucide-react';
import StudentProfile from './StudentProfile';
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Import our new modular components
import ApprovedJobsList from '../../components/Jobs/ApprovedJobsList';
import StudentApplicationsList from '../../components/Applications/StudentApplicationsList';
import Badge from '../../components/shared/Badge';
import Toast from '../../components/shared/Toast';
import JobMatchingComponent from '../../components/JobMatching/JobMatchingComponent';

// Badge and Toast components are now imported from shared components

// Student Profile Disclaimer for Unverified Students
const StudentProfileDisclaimer = ({ student, onClose, onReVerificationRequest }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-lg w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-amber-800 flex items-center gap-2">
              <AlertTriangle className="text-amber-500" size={24} />
              Profile Verification Required
            </h3>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X size={24} />
            </button>
          </div>
          
          <div className="mb-6">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-amber-800 mb-2">
                <strong>Hello {student?.name || 'Student'},</strong>
              </p>
              <p className="text-sm text-amber-700">
                Your profile is currently <strong>not verified</strong> by the TPO. This means you may not be eligible for placement opportunities until verification is complete.
              </p>
            </div>

            {student?.rejected && student?.rejectionReason && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-red-800 mb-2">Previous Rejection Reason:</h4>
                <p className="text-sm text-red-700">{student.rejectionReason}</p>
                {student.rejectedAt && (
                  <p className="text-xs text-red-600 mt-2">
                    Rejected on: {new Date(student.rejectedAt).toLocaleString()}
                  </p>
                )}
                {student?.rejected && onReVerificationRequest && (
                  <div className="mt-3">
                    <button
                      onClick={onReVerificationRequest}
                      className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Request Re-verification
                    </button>
                    <p className="text-xs text-gray-600 mt-1">
                      Click to re-submit your profile for verification after making the necessary changes.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              <h4 className="font-semibold text-gray-800">To complete verification, please ensure:</h4>
              <ul className="text-sm text-gray-600 space-y-2 ml-4">
                <li className="flex items-start gap-2">
                  <CheckCircle className="text-green-500 mt-0.5 flex-shrink-0" size={16} />
                  All profile information is complete and accurate
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="text-green-500 mt-0.5 flex-shrink-0" size={16} />
                  Valid resume has been uploaded
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="text-green-500 mt-0.5 flex-shrink-0" size={16} />
                  CGPA and academic records are correct
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="text-green-500 mt-0.5 flex-shrink-0" size={16} />
                  GitHub and LinkedIn profiles are properly linked
                </li>
              </ul>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              I Understand
            </button>
            {student?.rejected && onReVerificationRequest && (
              <button
                onClick={() => {
                  onReVerificationRequest();
                  onClose();
                }}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Request Re-verification
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                // Could navigate to profile edit page
                // navigate('/profile/edit');
              }}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Update Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Sidebar Component
const Sidebar = ({ collapsed, setCollapsed, currentRoute, setCurrentRoute, onLogout }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, route: '/dashboard' },
    { id: 'matching', label: 'Job Matching', icon: Target, route: '/matching' },
    { id: 'jobs', label: 'Job Search', icon: Briefcase, route: '/jobs' },
    { id: 'applications', label: 'My Applications', icon: FileText, route: '/applications' },
    { id: 'profile', label: 'My Profile', icon: User, route: '/profile' },
    { id: 'analytics', label: 'Application Analytics', icon: BarChart3, route: '/analytics' },
  ];

  useEffect(() => {
    const savedState = localStorage.getItem('studentSidebarCollapsed');
    if (savedState !== null) {
      setCollapsed(JSON.parse(savedState));
    }
  }, []);

  const toggleSidebar = () => {
    const newState = !collapsed;
    setCollapsed(newState);
    localStorage.setItem('studentSidebarCollapsed', JSON.stringify(newState));
  };

  return (
    <div className={`${collapsed ? 'w-20' : 'w-64'} bg-gradient-to-b from-green-600 to-green-800 text-white h-screen fixed left-0 top-0 transition-all duration-300 flex flex-col z-40`}>
      <div className="p-4 flex items-center justify-between border-b border-green-500">
        {!collapsed && <h2 className="text-xl font-bold">Student Portal</h2>}
        <button onClick={toggleSidebar} className="p-2 hover:bg-green-700 rounded-lg transition-colors">
          {collapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>
      
      <nav className="flex-1 py-4 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentRoute === item.route;
          return (
            <div key={item.id} className="relative group">
              <button
                onClick={() => setCurrentRoute(item.route)}
                className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-green-700 transition-all ${
                  isActive ? 'bg-green-700 border-l-4 border-white' : ''
                }`}
              >
                <Icon size={20} />
                {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
              </button>
              {collapsed && (
                <div className="absolute left-full ml-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-green-500 p-4">
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-green-700 rounded-lg transition-colors"
        >
          <LogOut size={20} />
          {!collapsed && <span className="text-sm font-medium">Logout</span>}
        </button>
      </div>
    </div>
  );
};

// Header Component
const HeaderBar = ({ collapsed, onLogout }) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className={`${collapsed ? 'ml-20' : 'ml-64'} transition-all duration-300 bg-white shadow-md fixed top-0 right-0 left-0 z-30`}>
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4 flex-1">
          <h1 className="text-2xl font-bold text-gray-800">Student Dashboard</h1>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-gray-100 rounded-lg relative">
            <Bell size={20} className="text-gray-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>
          <div className="relative">
            <button 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg"
            >
              <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white font-semibold">
                S
              </div>
              <ChevronDown size={16} className="text-gray-600" />
            </button>
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2">
                <button className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2" onClick={() => { setCurrentRoute('/profile'); setShowProfileMenu(false); }}>
                  <User size={16} />
                  <span>Profile</span>
                </button>
                <button 
                  onClick={onLogout}
                  className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2 text-red-600"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

// Dashboard Overview Component
const DashboardOverview = ({ applications = [] }) => {
  // DashboardOverview now only shows dynamic data from props (applications)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Applications</h3>
          <div className="space-y-3">
            {applications && applications.length > 0 ? (
              applications.slice(0, 3).map((app, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Briefcase size={16} className="text-gray-400" />
                  <div className="flex-1">
                    <span className="text-sm text-gray-700 font-medium">{app.position}</span>
                    <p className="text-xs text-gray-500">{app.company}</p>
                  </div>
                  <Badge variant={app.status?.toLowerCase() || 'default'}>{app.status}</Badge>
                </div>
              ))
            ) : (
              <div className="text-gray-400 text-sm">No recent applications found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Job Search Component - now uses the ApprovedJobsList component
const JobSearch = ({ student }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 p-3 rounded-lg">
          <Briefcase size={32} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Job Opportunities</h2>
          <p className="text-gray-600">Browse and apply to jobs approved by your TPO</p>
        </div>
      </div>

      {/* Approved Jobs List Component */}
      <ApprovedJobsList student={student} />
    </div>
  );
};

// Applications Component - now uses the StudentApplicationsList component
const Applications = ({ student }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-purple-100 p-3 rounded-lg">
          <FileText size={32} className="text-purple-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Applications</h2>
          <p className="text-gray-600">Track your job applications and their status</p>
        </div>
      </div>

      {/* Student Applications List Component */}
      <StudentApplicationsList student={student} />
    </div>
  );
}
// Profile Component
const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (user?.uid) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/api/students/${user.uid}`);
      const data = await response.json();
      
      if (response.ok) {
        setProfile(data);
      } else {
        console.error('Failed to fetch profile:', data.error);
        setError('Failed to load profile');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/students/${user.uid}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          branch: profile.branch,
          year: profile.year,
          cgpa: profile.cgpa,
          university: profile.university,
        }),
      });

      if (response.ok) {
        setIsEditing(false);
        // Show success message
      } else {
        console.error('Failed to save profile');
        // Show error message
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      // Show error message
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading profile...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 text-center">
        <p className="text-red-600">{error || 'Profile not found'}</p>
        <button 
          onClick={fetchProfile}
          className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-green-100 p-3 rounded-lg">
          <User size={32} className="text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
          <p className="text-gray-600">Manage your profile information and documents</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold">Profile Information</h3>
          <button
            onClick={isEditing ? saveProfile : () => setIsEditing(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
          >
            <Edit size={16} />
            {isEditing ? 'Save Changes' : 'Edit Profile'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={profile.name || ''}
              onChange={(e) => setProfile({...profile, name: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={profile.email || ''}
              onChange={(e) => setProfile({...profile, email: e.target.value})}
              disabled={true}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
            <input
              type="tel"
              value={profile.phone || ''}
              onChange={(e) => setProfile({...profile, phone: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">University</label>
            <input
              type="text"
              value={profile.university || ''}
              onChange={(e) => setProfile({...profile, university: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Branch</label>
            <select
              value={profile.branch || ''}
              onChange={(e) => setProfile({...profile, branch: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            >
              <option value="">Select Branch</option>
              <option value="Computer Science Engineering (CSE)">Computer Science Engineering (CSE)</option>
              <option value="Information Technology (IT)">Information Technology (IT)</option>
              <option value="Electronics and Communication Engineering (ECE)">Electronics and Communication Engineering (ECE)</option>
              <option value="Electrical Engineering (EE)">Electrical Engineering (EE)</option>
              <option value="Mechanical Engineering (MECH)">Mechanical Engineering (MECH)</option>
              <option value="Civil Engineering (CIVIL)">Civil Engineering (CIVIL)</option>
              <option value="Chemical Engineering (CHEM)">Chemical Engineering (CHEM)</option>
              <option value="Aerospace Engineering (AERO)">Aerospace Engineering (AERO)</option>
              <option value="Biotechnology (BT)">Biotechnology (BT)</option>
              <option value="Industrial Engineering (IE)">Industrial Engineering (IE)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Graduation Year</label>
            <input
              type="number"
              value={profile.year || ''}
              onChange={(e) => setProfile({...profile, year: parseInt(e.target.value) || ''})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">CGPA</label>
            <input
              type="number"
              step="0.1"
              value={profile.cgpa || ''}
              onChange={(e) => setProfile({...profile, cgpa: parseFloat(e.target.value) || ''})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Skills</label>
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill, idx) => (
              <Badge key={idx}>{skill}</Badge>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Projects</label>
          <ul className="list-disc list-inside space-y-1">
            {profile.projects.map((project, idx) => (
              <li key={idx} className="text-gray-700">{project}</li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Certifications</label>
          <ul className="list-disc list-inside space-y-1">
            {profile.certifications.map((cert, idx) => (
              <li key={idx} className="text-gray-700">{cert}</li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Resume</label>
          <a
            href={profile.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
          >
            <Download size={16} />
            Download Resume
          </a>
        </div>
      </div>
    </div>
  );
};

// Analytics Component
const Analytics = () => {
  // Fallback analytics data if backend is missing
  const fallbackStats = [
    { label: 'Total Applications', value: '0', color: 'gray' },
    { label: 'Interview Rate', value: '0%', color: 'gray' },
    { label: 'Success Rate', value: '0%', color: 'gray' },
    { label: 'Avg Response Time', value: '-' , color: 'gray' },
  ];
  const fallbackTrend = [
    { month: 'Jan', applications: 0 },
    { month: 'Feb', applications: 0 },
    { month: 'Mar', applications: 0 },
    { month: 'Apr', applications: 0 },
    { month: 'May', applications: 0 },
    { month: 'Jun', applications: 0 },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {fallbackStats.map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl shadow-md p-6">
            <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
            <h3 className={`text-3xl font-bold text-${stat.color}-800`}>{stat.value}</h3>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Application Trend Over Time</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={fallbackTrend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <RechartsTooltip />
            <Line type="monotone" dataKey="applications" stroke="#3b82f6" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// Main App Component
const Student = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [currentRoute, setCurrentRoute] = useState('/dashboard');
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [studentData, setStudentData] = useState(null);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleReVerificationRequest = async () => {
    if (!user || !user.uid) return;
    
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`http://localhost:8000/api/students/${user.uid}/request-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('Re-verification requested:', result.message);
        
        // Update student data to reflect new status
        setStudentData(prev => ({
          ...prev,
          pendingVerification: true,
          rejected: false,
          rejectionReason: null,
          rejectedAt: null
        }));
        
        // Show success message or update UI
        alert('Re-verification request submitted successfully!');
        // Close disclaimer after successful request
        setShowDisclaimer(false);
      } else {
        console.error('Failed to request re-verification');
        alert('Failed to submit re-verification request. Please try again.');
      }
    } catch (error) {
      console.error('Error requesting re-verification:', error);
      alert('Error submitting request. Please check your connection.');
    }
  };

  const [applications, setApplications] = useState([]);
  
  useEffect(() => {
    if (!user || !user.uid) return;
    
    // Fetch applications from backend using user's UID
    const fetchApplications = async () => {
      try {
        const idToken = await user.getIdToken();
        const response = await fetch(`http://localhost:8000/api/students/${user.uid}/applications`, {
          headers: {
            'Authorization': `Bearer ${idToken}`,
          },
        });
        const data = await response.json();
        setApplications(data.applications || []);
      } catch (error) {
        console.error('Error fetching applications:', error);
        setApplications([]);
      }
    };
    
    fetchApplications();
  }, [user]);

  // Fetch student data and check verification status
  const fetchStudentData = async () => {
    if (!user || !user.uid) return;
    
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`http://localhost:8000/api/students/${user.uid}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setStudentData(data);
        // Show disclaimer if student is not verified
        if (!data.verified) {
          setShowDisclaimer(true);
        }
      } else {
        throw new Error('Student not found');
      }
    } catch (err) {
      console.error('Error fetching student data:', err);
      // If student doesn't exist, they might need to complete registration
      setShowDisclaimer(true);
    }
  };

  useEffect(() => {
    fetchStudentData();
  }, [user]);

  // Refresh student data when returning to dashboard from profile
  useEffect(() => {
    if (currentRoute === '/dashboard' && user) {
      fetchStudentData();
    }
  }, [currentRoute, user]);

  const renderContent = () => {
    switch (currentRoute) {
      case '/dashboard':
        return <DashboardOverview applications={applications} />;
      case '/matching':
        return studentData ? <JobMatchingComponent studentId={studentData._id} /> : <div>Loading...</div>;
      case '/jobs':
        return <JobSearch student={studentData} />;
      case '/applications':
        return <Applications student={studentData} />;
      case '/profile':
        return <StudentProfile onProfileUpdate={fetchStudentData} />;
      case '/analytics':
        return <Analytics />;
      default:
        return <DashboardOverview applications={applications} />;
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar 
        collapsed={collapsed} 
        setCollapsed={setCollapsed} 
        currentRoute={currentRoute}
        setCurrentRoute={setCurrentRoute}
        onLogout={handleLogout}
      />
      <HeaderBar collapsed={collapsed} onLogout={handleLogout} setCurrentRoute={setCurrentRoute} />
      <main className={`${collapsed ? 'ml-20' : 'ml-64'} transition-all duration-300 pt-20 p-6`}>
        <div className="max-w-7xl mx-auto">
          {/* Verification Status Banner */}
          {studentData && !studentData.verified && (
            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="text-amber-500" size={20} />
                  <div>
                    <h4 className="font-semibold text-amber-800">Profile Verification Required</h4>
                    <p className="text-sm text-amber-700">
                      {studentData.rejected 
                        ? 'Your profile was rejected. Click to see details and update your information.'
                        : 'Your profile is awaiting TPO verification for placement eligibility.'
                      }
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDisclaimer(true)}
                  className="px-4 py-2 bg-amber-600 text-white text-sm rounded-lg hover:bg-amber-700"
                >
                  View Details
                </button>
              </div>
            </div>
          )}
          
          {renderContent()}
        </div>
      </main>

      {/* Show disclaimer if student is not verified */}
      {showDisclaimer && (
        <StudentProfileDisclaimer
          student={studentData}
          onClose={() => setShowDisclaimer(false)}
          onReVerificationRequest={handleReVerificationRequest}
        />
      )}
    </div>
  );
};

export default Student;



