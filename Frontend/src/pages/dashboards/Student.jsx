import { Award, BarChart3, Bell, Briefcase, Calendar, CheckCircle, ChevronDown, Clock, Code, DollarSign, Download, Eye, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, MapPin, Menu, Search, Target, TrendingUp, User, Users, X, XCircle, BookOpen, Star, Building, UserCheck, Send, Plus, Edit, Trash2 } from 'lucide-react';
import StudentProfile from './StudentProfile';
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Badge Component
const Badge = ({ children, variant = "default" }) => {
  const variants = {
    default: "bg-gray-100 text-gray-800",
    pending: "bg-yellow-100 text-yellow-800",
    "under review": "bg-blue-100 text-blue-800",
    "interview scheduled": "bg-green-100 text-green-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    active: "bg-green-100 text-green-800"
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${variants[variant.toLowerCase()] || variants.default}`}>
      {children}
    </span>
  );
};

// Toast Notification
const Toast = ({ message, type = "success", onClose }) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === "success" ? "bg-green-500" : "bg-red-500";

  return (
    <div className={`fixed bottom-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-slide-up z-50`}>
      {type === "success" ? <CheckCircle size={20} /> : <XCircle size={20} />}
      <span>{message}</span>
    </div>
  );
};

// Sidebar Component
const Sidebar = ({ collapsed, setCollapsed, currentRoute, setCurrentRoute, onLogout }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, route: '/dashboard' },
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

// Job Search Component
const JobSearch = () => {
  const [jobs, setJobs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/students')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data.jobs) && data.jobs.length > 0) {
          setJobs(data.jobs);
        } else {
          setJobs([]);
        }
      })
      .catch(() => {
        setJobs([]);
      });
  }, []);

  // Filter jobs by search term
  const filteredJobs = jobs.filter(
    job =>
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Dummy apply handler
  const handleApply = (jobId) => {
    setToast({ message: 'Applied successfully!', type: 'success' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 p-3 rounded-lg">
          <Briefcase size={32} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Job Search</h2>
          <p className="text-gray-600">Find and apply to jobs that match your skills</p>
        </div>
      </div>
      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by job title or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Job Cards */}
      <div className="space-y-4">
        {filteredJobs.length > 0 ? (
          filteredJobs.map((job) => (
            <div key={job.id} className="bg-white rounded-xl border shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{job.title}</h3>
                  <p className="text-gray-600 flex items-center gap-2 mb-2">
                    <Building size={16} />
                    {job.company}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <MapPin size={14} />
                      {job.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign size={14} />
                      {job.salary}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={14} />
                      {job.experience}
                    </div>
                  </div>
                </div>
                <Badge variant="active">Active</Badge>
              </div>
              <p className="text-gray-700 mb-4">{job.description}</p>
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-2 font-semibold">Required Skills:</p>
                <div className="flex flex-wrap gap-2">
                  {job.mandatorySkills.map((skill, idx) => (
                    <Badge key={idx} variant="default">{skill}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Posted: {new Date(job.postedOn).toLocaleDateString()}
                </div>
                <button
                  onClick={() => handleApply(job.id)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
                >
                  <Send size={16} />
                  Apply Now
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12 text-gray-500">
            No jobs found matching your criteria
          </div>
        )}
      </div>
    </div>
  );
};

// Applications Component
const Applications = ({ applications = [] }) => {
  const [filterStatus, setFilterStatus] = useState("all");

  const filteredApplications = applications.filter(app => 
    filterStatus === "all" || app.status.toLowerCase() === filterStatus.toLowerCase()
  );

  const statuses = ['all', 'under review', 'interview scheduled', 'approved', 'rejected'];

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

      {/* Filter */}
      <div className="bg-white rounded-xl border shadow-sm p-4">
        <div className="flex gap-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {statuses.map(status => (
              <option key={status} value={status}>
                {status === 'all' ? 'All Applications' : status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applied Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Interview Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredApplications.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{app.position}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.company}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{new Date(app.appliedDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">
                    {app.interviewDate ? new Date(app.interviewDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={app.status.toLowerCase()}>
                      {app.status}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button className="text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium transition-colors">
                      <Eye size={18} />
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredApplications.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No applications found
          </div>
        )}
      </div>
    </div>
  );
}
// Profile Component
const Profile = () => {
  const [profile, setProfile] = useState({
    name: "Rahul Sharma",
    email: "rahul.sharma@university.edu",
    phone: "+91 98765 43210",
    branch: "Computer Science",
    year: 2025,
    cgpa: 8.5,
    skills: ["React", "Node.js", "Python", "SQL"],
    projects: ["E-commerce Platform", "Chat Application"],
    certifications: ["AWS Certified", "Google Cloud Professional"],
    resume: "https://example.com/resume.pdf"
  });

  const [isEditing, setIsEditing] = useState(false);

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
            onClick={() => setIsEditing(!isEditing)}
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
              value={profile.name}
              onChange={(e) => setProfile({...profile, name: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({...profile, email: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
            <input
              type="tel"
              value={profile.phone}
              onChange={(e) => setProfile({...profile, phone: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Branch</label>
            <input
              type="text"
              value={profile.branch}
              onChange={(e) => setProfile({...profile, branch: e.target.value})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Graduation Year</label>
            <input
              type="number"
              value={profile.year}
              onChange={(e) => setProfile({...profile, year: parseInt(e.target.value)})}
              disabled={!isEditing}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">CGPA</label>
            <input
              type="number"
              step="0.1"
              value={profile.cgpa}
              onChange={(e) => setProfile({...profile, cgpa: parseFloat(e.target.value)})}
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

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const [applications, setApplications] = useState([]);
  useEffect(() => {
  // Fetch applications from backend
  fetch('http://localhost:8000/api/students/applications')
      .then(res => res.json())
      .then(data => setApplications(data.applications || []))
      .catch(() => setApplications([]));
  }, []);

  const renderContent = () => {
    switch (currentRoute) {
      case '/dashboard':
        return <DashboardOverview applications={applications} />;
      case '/jobs':
        return <JobSearch />;
      case '/applications':
        return <Applications applications={applications} />;
      case '/profile':
        return <StudentProfile />;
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
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Student;



