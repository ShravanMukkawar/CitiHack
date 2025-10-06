import React, { useState } from 'react';
import { Briefcase, Users, Calendar, TrendingUp, Plus, Eye, Edit, Trash2, CheckCircle, Clock, XCircle, LayoutDashboard, FileText, Building2, Settings, LogOut, Bell, Search, Menu, X, BarChart3, MessageSquare, Award, UserCheck, Moon, Sun, Download, Filter } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

export default function CompanyDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  
  const stats = [
    { label: 'Active Jobs', value: '12', icon: Briefcase, color: 'from-blue-500 to-blue-600', change: '+2 this week', trend: 'up' },
    { label: 'Total Applications', value: '234', icon: Users, color: 'from-emerald-500 to-emerald-600', change: '+45 this week', trend: 'up' },
    { label: 'Interviews Scheduled', value: '18', icon: Calendar, color: 'from-purple-500 to-purple-600', change: '+5 this week', trend: 'up' },
    { label: 'Hiring Rate', value: '68%', icon: TrendingUp, color: 'from-orange-500 to-orange-600', change: '+12% this month', trend: 'up' },
    { label: 'Interns Placed', value: '45', icon: UserCheck, color: 'from-teal-500 to-teal-600', change: '+8 this month', trend: 'up' },
    { label: 'Full-Time Hires', value: '28', icon: Award, color: 'from-pink-500 to-pink-600', change: '+6 this month', trend: 'up' }
  ];

  const placementTypeData = [
    { name: 'Full-Time', value: 28, color: '#3b82f6' },
    { name: 'Internship', value: 45, color: '#10b981' }
  ];

  const internToPPOData = [
    { name: 'PPO Converted', value: 32, color: '#8b5cf6' },
    { name: 'Not Converted', value: 13, color: '#f59e0b' }
  ];

  const departmentWiseHiring = [
    { department: 'Engineering', interns: 20, fullTime: 12, ppo: 15 },
    { department: 'Analytics', interns: 12, fullTime: 8, ppo: 9 },
    { department: 'Design', interns: 8, fullTime: 5, ppo: 6 },
    { department: 'Product', interns: 5, fullTime: 3, ppo: 2 }
  ];

  const recentApplications = [
    { id: 1, name: 'Rajesh Kumar', position: 'Software Engineer', status: 'pending', appliedDate: '2024-10-05', skills: 'React, Node.js', college: 'IIT Bombay', experience: '0-1 years' },
    { id: 2, name: 'Priya Sharma', position: 'Data Analyst', status: 'approved', appliedDate: '2024-10-04', skills: 'Python, SQL', college: 'BITS Pilani', experience: '1-2 years' },
    { id: 3, name: 'Amit Patel', position: 'UI/UX Designer', status: 'pending', appliedDate: '2024-10-04', skills: 'Figma, Adobe XD', college: 'NIT Trichy', experience: '0-1 years' },
    { id: 4, name: 'Sneha Reddy', position: 'Software Engineer', status: 'rejected', appliedDate: '2024-10-03', skills: 'Java, Spring', college: 'VIT Vellore', experience: '2-3 years' },
    { id: 5, name: 'Vikram Singh', position: 'Product Manager', status: 'approved', appliedDate: '2024-10-02', skills: 'Agile, JIRA', college: 'IIT Delhi', experience: '3-4 years' },
    { id: 6, name: 'Ananya Desai', position: 'Data Analyst', status: 'pending', appliedDate: '2024-10-01', skills: 'R, Tableau', college: 'IIT Madras', experience: '1-2 years' }
  ];

  const jobPostings = [
    { id: 1, title: 'Software Engineer', department: 'Engineering', applicants: 45, posted: '2024-09-20', status: 'active', location: 'Bangalore', type: 'Full-Time' },
    { id: 2, title: 'Data Analyst', department: 'Analytics', applicants: 32, posted: '2024-09-25', status: 'active', location: 'Pune', type: 'Full-Time' },
    { id: 3, title: 'UI/UX Designer', department: 'Design', applicants: 28, posted: '2024-09-28', status: 'active', location: 'Mumbai', type: 'Internship' },
    { id: 4, title: 'Product Manager', department: 'Product', applicants: 19, posted: '2024-10-01', status: 'active', location: 'Hyderabad', type: 'Full-Time' },
    { id: 5, title: 'Frontend Developer', department: 'Engineering', applicants: 38, posted: '2024-09-15', status: 'active', location: 'Bangalore', type: 'Internship' }
  ];

  const upcomingEvents = [
    { id: 1, title: 'Campus Drive - IIT Bombay', date: '2024-10-15', time: '10:00 AM', type: 'Campus Visit', attendees: 120 },
    { id: 2, title: 'Technical Interview Round', date: '2024-10-10', time: '02:00 PM', type: 'Interview', attendees: 18 },
    { id: 3, title: 'HR Discussion Panel', date: '2024-10-12', time: '11:00 AM', type: 'Discussion', attendees: 25 }
  ];

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'jobs', label: 'Job Postings', icon: Briefcase },
    { id: 'applications', label: 'Applications', icon: FileText },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'company', label: 'Company Profile', icon: Building2 },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const getStatusBadge = (status) => {
    const lightStyles = {
      pending: 'bg-amber-50 text-amber-700 border-amber-200',
      approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      rejected: 'bg-red-50 text-red-700 border-red-200',
      active: 'bg-blue-50 text-blue-700 border-blue-200'
    };
    const darkStyles = {
      pending: 'bg-amber-900/30 text-amber-400 border-amber-800',
      approved: 'bg-emerald-900/30 text-emerald-400 border-emerald-800',
      rejected: 'bg-red-900/30 text-red-400 border-red-800',
      active: 'bg-blue-900/30 text-blue-400 border-blue-800'
    };
    return darkMode ? darkStyles[status] : lightStyles[status];
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: <Clock className="w-3.5 h-3.5" />,
      approved: <CheckCircle className="w-3.5 h-3.5" />,
      rejected: <XCircle className="w-3.5 h-3.5" />
    };
    return icons[status];
  };

  return (
    <div className={`flex h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-72' : 'w-0'} ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-r transition-all duration-300 overflow-hidden flex flex-col shadow-xl`}>
        <div className={`p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className={`font-bold text-lg ${darkMode ? 'text-white' : 'text-gray-900'}`}>TechCorp</h2>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Solutions Pvt. Ltd.</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                activeTab === item.id
                  ? darkMode 
                    ? 'bg-blue-900/50 text-blue-400 shadow-lg shadow-blue-900/20' 
                    : 'bg-blue-50 text-blue-700 shadow-sm'
                  : darkMode
                    ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className={`p-4 border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
          <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
            darkMode ? 'text-red-400 hover:bg-red-900/20' : 'text-red-600 hover:bg-red-50'
          }`}>
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b px-8 py-5 shadow-sm`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className={`p-2.5 rounded-xl transition ${
                  darkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <div>
                <h1 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {navItems.find(item => item.id === activeTab)?.label}
                </h1>
                <p className={`text-sm mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Welcome back, HR Manager
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className={`w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`} />
                <input 
                  type="text" 
                  placeholder="Search applications, jobs..."
                  className={`pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 w-80 transition ${
                    darkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                      : 'bg-gray-50 border-gray-200 border text-gray-900'
                  }`}
                />
              </div>
              <button 
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2.5 rounded-xl transition ${
                  darkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
                }`}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button className={`relative p-2.5 rounded-xl transition ${
                darkMode ? 'hover:bg-gray-700 text-gray-400' : 'hover:bg-gray-100 text-gray-600'
              }`}>
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-gray-800"></span>
              </button>
              <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center text-white font-semibold shadow-lg">
                HM
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-8">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {stats.map((stat, idx) => (
                  <div key={idx} className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm p-6 border hover:shadow-lg transition-all`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className={`bg-gradient-to-br ${stat.color} p-3.5 rounded-xl shadow-lg`}>
                        <stat.icon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                    <h3 className={`text-3xl font-bold mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{stat.value}</h3>
                    <p className={`text-sm mb-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{stat.label}</p>
                    <p className={`text-xs font-medium ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>{stat.change}</p>
                  </div>
                ))}
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Placement Type Pie Chart */}
                <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border p-6`}>
                  <h3 className={`text-lg font-semibold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Placement Distribution</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={placementTypeData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {placementTypeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={darkMode ? { backgroundColor: '#1f2937', border: '1px solid #374151' } : {}} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-6 flex justify-center gap-6">
                    {placementTypeData.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                        <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{item.name}: {item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Intern to PPO Conversion */}
                <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border p-6`}>
                  <h3 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Intern to PPO Conversion</h3>
                  <p className="text-3xl font-bold text-purple-600 mb-1">71%</p>
                  <p className={`text-sm mb-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Conversion Rate</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={internToPPOData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        fill="#8884d8"
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {internToPPOData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={darkMode ? { backgroundColor: '#1f2937', border: '1px solid #374151' } : {}} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-6 space-y-3">
                    {internToPPOData.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                          <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{item.name}</span>
                        </div>
                        <span className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Key Metrics */}
                <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white">
                  <h3 className="text-lg font-semibold mb-6">Placement Metrics</h3>
                  <div className="space-y-4">
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4">
                      <p className="text-sm opacity-90 mb-1">Total Placements</p>
                      <p className="text-3xl font-bold">73</p>
                    </div>
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4">
                      <p className="text-sm opacity-90 mb-1">PPO Offers</p>
                      <p className="text-3xl font-bold">32</p>
                      <p className="text-xs opacity-75 mt-1">Out of 45 interns</p>
                    </div>
                    <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-4">
                      <p className="text-sm opacity-90 mb-1">Avg. Time to Hire</p>
                      <p className="text-3xl font-bold">18</p>
                      <p className="text-xs opacity-75 mt-1">Days</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Department-wise Hiring Bar Chart */}
              <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border p-6`}>
                <h3 className={`text-lg font-semibold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Department-wise Hiring Overview</h3>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={departmentWiseHiring}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#f0f0f0'} />
                    <XAxis dataKey="department" stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                    <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                    <Tooltip contentStyle={darkMode ? { backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff' } : {}} />
                    <Bar dataKey="interns" fill="#10b981" name="Interns" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="fullTime" fill="#3b82f6" name="Full-Time" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="ppo" fill="#8b5cf6" name="PPO Conversions" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Applications */}
                <div className={`lg:col-span-2 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border`}>
                  <div className={`p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                    <div className="flex items-center justify-between">
                      <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Recent Applications</h3>
                      <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
                    </div>
                  </div>
                  <div className="p-6 space-y-4">
                    {recentApplications.slice(0, 5).map((app) => (
                      <div key={app.id} className={`flex items-center justify-between p-5 rounded-xl transition-all ${
                        darkMode ? 'bg-gray-700/50 hover:bg-gray-700' : 'bg-gray-50 hover:bg-gray-100'
                      }`}>
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center text-white font-semibold text-lg shadow-md">
                            {app.name.charAt(0)}
                          </div>
                          <div>
                            <p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{app.name}</p>
                            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{app.position}</p>
                            <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>{app.college} • {app.experience}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border ${getStatusBadge(app.status)}`}>
                            {getStatusIcon(app.status)}
                            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                          </span>
                          <button className={`transition ${darkMode ? 'text-gray-500 hover:text-blue-400' : 'text-gray-400 hover:text-blue-600'}`}>
                            <Eye className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Upcoming Events */}
                <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border`}>
                  <div className={`p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                    <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Upcoming Events</h3>
                  </div>
                  <div className="p-6 space-y-4">
                    {upcomingEvents.map((event) => (
                      <div key={event.id} className={`p-5 rounded-xl border ${
                        darkMode ? 'bg-gradient-to-br from-blue-900/30 to-purple-900/30 border-blue-800/50' : 'bg-gradient-to-br from-blue-50 to-purple-50 border-blue-100'
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                            <Calendar className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`font-semibold text-sm mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{event.title}</p>
                            <p className={`text-xs mb-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{event.date} • {event.time}</p>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs px-2.5 py-1 rounded-lg border ${
                                darkMode ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-white border-gray-200 text-gray-700'
                              }`}>
                                {event.attendees} attendees
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Job Postings Tab */}
          {activeTab === 'jobs' && (
            <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border`}>
              <div className={`p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>All Job Postings</h3>
                    <p className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Manage and track all active job positions</p>
                  </div>
                  <div className="flex gap-3">
                    <button className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition text-sm font-medium border ${
                      darkMode ? 'border-gray-700 text-gray-300 hover:bg-gray-700' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}>
                      <Filter className="w-4 h-4" />
                      Filter
                    </button>
                    <button className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2.5 rounded-xl hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-lg shadow-blue-500/20">
                      <Plus className="w-4 h-4" />
                      Post New Job
                    </button>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-200'} border-b`}>
                    <tr>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Job Title</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Department</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Type</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Location</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Applicants</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Posted</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Status</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${darkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
                    {jobPostings.map((job) => (
                      <tr key={job.id} className={`transition ${darkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}>
                        <td className="px-6 py-5">
                          <p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{job.title}</p>
                        </td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{job.department}</td>
                        <td className="px-6 py-5">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                            job.type === 'Full-Time' 
                              ? darkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-50 text-blue-700'
                              : darkMode ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-50 text-purple-700'
                          }`}>
                            {job.type}
                          </span>
                        </td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{job.location}</td>
                        <td className="px-6 py-5">
                          <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl text-sm font-semibold ${
                            darkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {job.applicants}
                          </span>
                        </td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{job.posted}</td>
                        <td className="px-6 py-5">
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${getStatusBadge(job.status)}`}>
                            {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex gap-2">
                            <button className={`p-2 rounded-lg transition ${
                              darkMode ? 'text-gray-500 hover:text-blue-400 hover:bg-blue-900/20' : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
                            }`}>
                              <Eye className="w-4 h-4" />
                            </button>
                            <button className={`p-2 rounded-lg transition ${
                              darkMode ? 'text-gray-500 hover:text-emerald-400 hover:bg-emerald-900/20' : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}>
                              <Edit className="w-4 h-4" />
                            </button>
                            <button className={`p-2 rounded-lg transition ${
                              darkMode ? 'text-gray-500 hover:text-red-400 hover:bg-red-900/20' : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                            }`}>
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Applications Tab */}
          {activeTab === 'applications' && (
            <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border`}>
              <div className={`p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>All Applications</h3>
                    <p className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Review and manage candidate applications</p>
                  </div>
                  <button className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition text-sm font-medium border ${
                    darkMode ? 'border-gray-700 text-gray-300 hover:bg-gray-700' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}>
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-900/50 border-gray-700' : 'bg-gray-50 border-gray-200'} border-b`}>
                    <tr>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Candidate</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Position</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>College</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Experience</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Skills</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Applied</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Status</th>
                      <th className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${darkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
                    {recentApplications.map((app) => (
                      <tr key={app.id} className={`transition ${darkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center text-white font-semibold shadow-md">
                              {app.name.charAt(0)}
                            </div>
                            <span className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{app.name}</span>
                          </div>
                        </td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{app.position}</td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{app.college}</td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{app.experience}</td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{app.skills}</td>
                        <td className={`px-6 py-5 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{app.appliedDate}</td>
                        <td className="px-6 py-5">
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 w-fit border ${getStatusBadge(app.status)}`}>
                            {getStatusIcon(app.status)}
                            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex gap-2">
                            <button className={`p-2 rounded-lg transition ${
                              darkMode ? 'text-gray-500 hover:text-blue-400 hover:bg-blue-900/20' : 'text-gray-400 hover:text-blue-600 hover:bg-blue-50'
                            }`}>
                              <Eye className="w-4 h-4" />
                            </button>
                            <button className={`p-2 rounded-lg transition ${
                              darkMode ? 'text-gray-500 hover:text-emerald-400 hover:bg-emerald-900/20' : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}>
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button className={`p-2 rounded-lg transition ${
                              darkMode ? 'text-gray-500 hover:text-red-400 hover:bg-red-900/20' : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                            }`}>
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Events Tab */}
          {activeTab === 'events' && (
            <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border`}>
              <div className={`p-6 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Upcoming Events</h3>
                    <p className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Schedule and manage recruitment events</p>
                  </div>
                  <button className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2.5 rounded-xl hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-lg shadow-blue-500/20">
                    <Plus className="w-4 h-4" />
                    Create Event
                  </button>
                </div>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {upcomingEvents.map((event) => (
                  <div key={event.id} className={`border rounded-2xl p-6 transition-all ${
                    darkMode ? 'border-gray-700 bg-gray-700/30 hover:bg-gray-700/50' : 'border-gray-200 hover:shadow-lg hover:border-gray-300'
                  }`}>
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                        <Calendar className="w-7 h-7 text-white" />
                      </div>
                      <div className="flex-1">
                        <h4 className={`font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{event.title}</h4>
                        <div className="space-y-2.5">
                          <p className={`text-sm flex items-center gap-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            <Calendar className="w-4 h-4" />
                            {event.date} • {event.time}
                          </p>
                          <p className={`text-sm flex items-center gap-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            <Users className="w-4 h-4" />
                            {event.attendees} Attendees
                          </p>
                          <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-medium border ${
                            darkMode ? 'bg-blue-900/30 text-blue-400 border-blue-800' : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                            {event.type}
                          </span>
                        </div>
                        <div className="flex gap-3 mt-5">
                          <button className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition text-sm font-medium shadow-md">
                            View Details
                          </button>
                          <button className={`px-4 py-2.5 border rounded-xl transition text-sm font-medium ${
                            darkMode ? 'border-gray-700 text-gray-300 hover:bg-gray-700' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}>
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Other Tabs */}
          {['analytics', 'messages', 'company', 'settings'].includes(activeTab) && (
            <div className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'} rounded-2xl shadow-sm border p-16 text-center`}>
              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-5 ${
                darkMode ? 'bg-gray-700' : 'bg-gray-100'
              }`}>
                {navItems.find(item => item.id === activeTab)?.icon && 
                  React.createElement(navItems.find(item => item.id === activeTab).icon, { 
                    className: `w-10 h-10 ${darkMode ? 'text-gray-500' : 'text-gray-400'}` 
                  })
                }
              </div>
              <h3 className={`text-xl font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                {navItems.find(item => item.id === activeTab)?.label}
              </h3>
              <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>This section is under development</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}