import { Award, BarChart3, Bell, Briefcase, Calendar, CheckCircle, ChevronDown, Clock, Code, DollarSign, Download, Eye, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, MapPin, Menu, Search, Target, TrendingUp, User, Users, X, XCircle, Building, UserCheck, Send, Plus, Edit, Trash2, Filter, Star, Phone, ExternalLink } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Dummy Data
const MOCK_JOBS = [
  {
    location: "Pune, India",
    type: "Full-time",
    salary: "₹5-8 LPA",
    experience: "0-2 years",
    openings: 2,
    applicants: 12,
    status: "closed",
    postedDate: "2025-01-05",
    description: "Create beautiful and responsive user interfaces for our web applications.",
    mandatorySkills: ["HTML", "CSS", "JavaScript"],
    importantSkills: ["React", "Tailwind CSS", "Git"],
    niceToHaveSkills: ["Next.js", "TypeScript", "Figma"]
  }
];

const MOCK_APPLICATIONS = [
  {
    id: 1,
    name: "Rahul Sharma",
    email: "rahul.sharma@university.edu",
    phone: "+91 98765 43210",
    university: "IIT Delhi",
    branch: "Computer Science",
    year: 2025,
    cgpa: 8.5,
    jobId: 1,
    position: "Software Development Engineer",
    status: "Under Review",
    appliedDate: "2025-01-16",
    interviewDate: null,
    skills: ["React", "Node.js", "Python", "SQL"],
    resume: "https://example.com/resume1.pdf"
  },
  {
    id: 2,
    name: "Priya Patel",
    email: "priya.patel@university.edu",
    phone: "+91 98765 43211",
    university: "IIT Bombay",
    branch: "Electronics",
    year: 2024,
    cgpa: 9.2,
    jobId: 2,
    position: "Data Analyst",
    status: "Interview Scheduled",
    appliedDate: "2025-01-12",
    interviewDate: "2025-01-25",
    skills: ["Python", "SQL", "Tableau", "Statistics"],
    resume: "https://example.com/resume2.pdf"
  },
  {
    id: 3,
    name: "Amit Kumar",
    email: "amit.kumar@university.edu",
    phone: "+91 98765 43212",
    university: "IIT Kanpur",
    branch: "Mechanical",
    year: 2025,
    cgpa: 7.8,
    jobId: 3,
    position: "Frontend Developer",
    status: "Rejected",
    appliedDate: "2025-01-08",
    interviewDate: null,
    skills: ["HTML", "CSS", "JavaScript", "React"],
    resume: "https://example.com/resume3.pdf"
  }
];

const APPLICATION_TREND = [
  { month: 'Jan', applications: 45 },
  { month: 'Feb', applications: 52 },
  { month: 'Mar', applications: 38 },
  { month: 'Apr', applications: 61 },
  { month: 'May', applications: 48 },
  { month: 'Jun', applications: 55 },
];

const DEPARTMENT_STATS = [
  { department: 'Engineering', applications: 120, hired: 8 },
  { department: 'Analytics', applications: 45, hired: 3 },
  { department: 'Design', applications: 32, hired: 2 },
  { department: 'Marketing', applications: 28, hired: 1 },
];

// Badge Component
const Badge = ({ children, variant = "default" }) => {
  const variants = {
    default: "bg-gray-100 text-gray-800",
    pending: "bg-yellow-100 text-yellow-800",
    "under review": "bg-blue-100 text-blue-800",
    "interview scheduled": "bg-green-100 text-green-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    active: "bg-green-100 text-green-800",
    closed: "bg-gray-100 text-gray-800"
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
    { id: 'jobs', label: 'Job Management', icon: Briefcase, route: '/jobs' },
    { id: 'applications', label: 'Applications', icon: FileText, route: '/applications' },
    { id: 'candidates', label: 'Candidate Pool', icon: Users, route: '/candidates' },
    { id: 'analytics', label: 'Recruitment Analytics', icon: BarChart3, route: '/analytics' },
  ];

  useEffect(() => {
    const savedState = localStorage.getItem('companySidebarCollapsed');
    if (savedState !== null) {
      setCollapsed(JSON.parse(savedState));
    }
  }, []);

  const toggleSidebar = () => {
    const newState = !collapsed;
    setCollapsed(newState);
    localStorage.setItem('companySidebarCollapsed', JSON.stringify(newState));
  };

  return (
    <div className={`${collapsed ? 'w-20' : 'w-64'} bg-gradient-to-b from-purple-600 to-purple-800 text-white h-screen fixed left-0 top-0 transition-all duration-300 flex flex-col z-40`}>
      <div className="p-4 flex items-center justify-between border-b border-purple-500">
        {!collapsed && <h2 className="text-xl font-bold">Company Portal</h2>}
        <button onClick={toggleSidebar} className="p-2 hover:bg-purple-700 rounded-lg transition-colors">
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
                className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-700 transition-all ${
                  isActive ? 'bg-purple-700 border-l-4 border-white' : ''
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

      <div className="border-t border-purple-500 p-4">
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-700 rounded-lg transition-colors"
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
          <h1 className="text-2xl font-bold text-gray-800">Company Dashboard</h1>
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
              <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                C
              </div>
              <ChevronDown size={16} className="text-gray-600" />
            </button>
            
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2">
                <button className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2">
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
const DashboardOverview = () => {
  const stats = [
    { label: 'Active Job Postings', value: '8', change: '+2 this week', icon: Briefcase, color: 'blue' },
    { label: 'Total Applications', value: '156', change: '+23 this week', icon: FileText, color: 'green' },
    { label: 'Pending Reviews', value: '23', change: '-5 this week', icon: Clock, color: 'yellow' },
    { label: 'Successful Hires', value: '12', change: '+3 this week', icon: UserCheck, color: 'purple' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
                  <h3 className="text-3xl font-bold text-gray-800">{stat.value}</h3>
                  <p className="text-green-600 text-sm mt-2 flex items-center gap-1">
                    <TrendingUp size={14} />
                    {stat.change}
                  </p>
                </div>
                <div className={`p-3 bg-${stat.color}-100 rounded-lg`}>
                  <Icon size={24} className={`text-${stat.color}-600`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Applications</h3>
          <div className="space-y-3">
            {MOCK_APPLICATIONS.slice(0, 3).map((app, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <User size={16} className="text-gray-400" />
                <div className="flex-1">
                  <span className="text-sm text-gray-700 font-medium">{app.name}</span>
                  <p className="text-xs text-gray-500">{app.position}</p>
                </div>
                <Badge variant={app.status.toLowerCase()}>{app.status}</Badge>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Upcoming Interviews</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Calendar size={16} className="text-blue-600" />
                <div>
                  <span className="text-sm text-gray-700 font-medium">Priya Patel - Data Analyst</span>
                  <p className="text-xs text-gray-500">Jan 25, 2025 at 2:00 PM</p>
                </div>
              </div>
              <Clock size={16} className="text-blue-600" />
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Calendar size={16} className="text-green-600" />
                <div>
                  <span className="text-sm text-gray-700 font-medium">Rahul Sharma - Software Engineer</span>
                  <p className="text-xs text-gray-500">Jan 28, 2025 at 10:00 AM</p>
                </div>
              </div>
              <Clock size={16} className="text-green-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Job Management Component
const JobManagement = () => {
  const [jobs, setJobs] = useState([]);
  useEffect(() => {
    // Load recruiter and their posted jobs by firebase UID
    let mounted = true;
    (async () => {
      try {
        if (!user || !user.uid) return;
        const res = await fetch(`http://localhost:8000/api/recruiters/uid/${user.uid}`);
        if (!res.ok) return;
        const r = await res.json();
        if (!mounted) return;
        setJobs(r.jobPosts || []);
      } catch (err) {
        console.error('Failed to load recruiter jobs', err);
      }
    })();
    return () => { mounted = false };
  }, []);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showJobForm, setShowJobForm] = useState(false);
  const [toast, setToast] = useState(null);
  const { user } = useAuth();

  // Job form state
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobSalary, setJobSalary] = useState('');
  const [jobEmploymentType, setJobEmploymentType] = useState('Full-time');
  const [jobBranch, setJobBranch] = useState('');
  const [jobTargetUniversity, setJobTargetUniversity] = useState('');
  const [jobSkills, setJobSkills] = useState(''); // comma separated
  const [submitting, setSubmitting] = useState(false);
  const [jobFile, setJobFile] = useState(null);

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || job.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleCreateJob = () => {
    setShowJobForm(true);
  };

  const handleDeleteJob = (jobId) => {
    setJobs(jobs.filter(job => job.id !== jobId));
    setToast({ message: "Job posting deleted successfully!", type: "success" });
  };

  const handleToggleStatus = (jobId) => {
    setJobs(jobs.map(job => 
      job.id === jobId 
        ? { ...job, status: job.status === 'active' ? 'closed' : 'active' }
        : job
    ));
    setToast({ message: "Job status updated successfully!", type: "success" });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-3 rounded-lg">
            <Briefcase size={32} className="text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Job Management</h2>
            <p className="text-gray-600">Create and manage job postings</p>
          </div>
        </div>
        <button
          onClick={handleCreateJob}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
        >
          <Plus size={20} />
          Post New Job
        </button>
      </div>

      {/* Job Form Modal */}
      {showJobForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-40 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Post a New Job</h3>
              <button onClick={() => setShowJobForm(false)} className="text-gray-500 hover:text-gray-700">Close</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600">Job Title</label>
                <input value={jobTitle} onChange={e => setJobTitle(e.target.value)} className="w-full mt-1 p-2 border rounded" />
              </div>
              <div>
                <label className="block text-sm text-gray-600">Description</label>
                <textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)} className="w-full mt-1 p-2 border rounded" rows={4} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600">Branch (eligibility)</label>
                  <input value={jobBranch} onChange={e => setJobBranch(e.target.value)} className="w-full mt-1 p-2 border rounded" placeholder="e.g. Computer Science" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Target University (optional)</label>
                  <input value={jobTargetUniversity} onChange={e => setJobTargetUniversity(e.target.value)} className="w-full mt-1 p-2 border rounded" placeholder="e.g. IIT Bombay" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600">Location</label>
                  <input value={jobLocation} onChange={e => setJobLocation(e.target.value)} className="w-full mt-1 p-2 border rounded" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Salary Range</label>
                  <input value={jobSalary} onChange={e => setJobSalary(e.target.value)} className="w-full mt-1 p-2 border rounded" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600">Employment Type</label>
                  <select value={jobEmploymentType} onChange={e => setJobEmploymentType(e.target.value)} className="w-full mt-1 p-2 border rounded">
                    <option>Full-time</option>
                    <option>Part-time</option>
                    <option>Internship</option>
                    <option>Contract</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Skills (comma separated)</label>
                  <input value={jobSkills} onChange={e => setJobSkills(e.target.value)} className="w-full mt-1 p-2 border rounded" placeholder="React,Node.js,SQL" />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600">Job Description PDF (optional)</label>
                <input type="file" accept="application/pdf" onChange={e => setJobFile(e.target.files[0])} className="w-full mt-1" />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={async () => {
                    // Submit new job (multipart)
                    if (!jobTitle) { setToast({ message: 'Title is required', type: 'error' }); return; }
                    setSubmitting(true);
                    try {
                      // find recruiter by firebase uid
                      const rRes = await fetch('http://localhost:8000/api/recruiters');
                      const rData = await rRes.json();
                      const recruiter = (rData || []).find(r => r.firebaseUid === (user && user.uid));
                      if (!recruiter) {
                        setToast({ message: 'Recruiter profile not found. Please create recruiter account.', type: 'error' });
                        setSubmitting(false);
                        return;
                      }

                      const formData = new FormData();
                      formData.append('recruiterId', recruiter._id);
                      formData.append('title', jobTitle);
                      formData.append('description', jobDescription);
                      formData.append('location', jobLocation);
                      formData.append('salaryRange', jobSalary);
                      formData.append('employmentType', jobEmploymentType);
                      formData.append('branch', jobBranch);
                      formData.append('targetUniversity', jobTargetUniversity);
                      formData.append('skillsRequired', JSON.stringify(jobSkills ? jobSkills.split(',').map(s => s.trim()).filter(Boolean) : []));
                      if (jobFile) formData.append('jobDescriptionFile', jobFile, jobFile.name);

                      const res = await fetch('http://localhost:8000/api/jobs', {
                        method: 'POST',
                        body: formData
                      });
                      if (!res.ok) throw new Error('Failed to create job');
                      const data = await res.json();
                      // append returned job to local state
                      setJobs(prev => [ ...(prev || []), data.job ]);
                      setShowJobForm(false);
                      setToast({ message: 'Job posted and pending university approval', type: 'success' });
                    } catch (err) {
                      console.error('post job error', err);
                      setToast({ message: 'Error posting job', type: 'error' });
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
                  disabled={submitting}
                >
                  {submitting ? 'Posting...' : 'Post Job & Request Approval'}
                </button>
                <button onClick={() => setShowJobForm(false)} className="bg-gray-200 px-4 py-2 rounded">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by job title or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-3">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Job Cards */}
      <div className="space-y-4">
        {filteredJobs.map((job) => (
          <div key={job._id || job.id} className="bg-white rounded-xl border shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{job.title}</h3>
                <p className="text-gray-600 flex items-center gap-2 mb-2">
                  <Building size={16} />
                  {job.company || job.department || ''} • {job.location}
                </p>
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                  <div className="flex items-center gap-1">
                    <DollarSign size={14} />
                    {job.salary}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock size={14} />
                    {job.experience}
                  </div>
                  <div className="flex items-center gap-1">
                    <Users size={14} />
                    {job.applicants} applicants
                  </div>
                </div>
                <p className="text-gray-700 mb-3">{job.description}</p>
                <div className="flex flex-wrap gap-2">
                  {(job.mandatorySkills || job.skillsRequired || []).slice(0, 3).map((skill, idx) => (
                    <Badge key={idx}>{skill}</Badge>
                  ))}
                  {((job.mandatorySkills || job.skillsRequired) && (job.mandatorySkills || job.skillsRequired).length > 3) && (
                    <span className="text-xs text-gray-500">+{(job.mandatorySkills || job.skillsRequired).length - 3} more</span>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {/* derive status from backend fields */}
                <Badge variant={job.pendingApproval ? 'pending' : (job.verified ? 'approved' : (job.rejectedAt ? 'rejected' : 'default'))}>
                  {job.pendingApproval ? 'Pending' : (job.verified ? 'Approved' : (job.rejectedAt ? 'Rejected' : 'Unknown'))}
                </Badge>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggleStatus(job.id)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    {job.status === 'active' ? 'Close' : 'Reopen'}
                  </button>
                  <button
                    onClick={() => handleDeleteJob(job.id)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
            {job.jobDescriptionFile && (
              <div className="mb-3">
                <a href={job.jobDescriptionFile} target="_blank" rel="noreferrer" className="text-blue-600">Download Job Description (PDF)</a>
              </div>
            )}
            {job.branch && (
              <div className="mb-3 text-sm text-gray-600">Branch: <strong>{job.branch}</strong></div>
            )}
            {job.targetUniversity && (
              <div className="mb-3 text-sm text-gray-600">Target University: <strong>{job.targetUniversity}</strong></div>
            )}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-gray-500">
                Posted: {new Date(job.postedDate).toLocaleDateString()}
              </div>
              <button className="text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium transition-colors">
                <Eye size={16} />
                View Details
              </button>
            </div>
          </div>
        ))}

        {filteredJobs.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No job postings found
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

// Applications Component
const Applications = () => {
  const [applications, setApplications] = useState(MOCK_APPLICATIONS);
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedApplication, setSelectedApplication] = useState(null);

  const filteredApplications = applications.filter(app => 
    filterStatus === "all" || app.status.toLowerCase() === filterStatus.toLowerCase()
  );

  const statuses = ['all', 'under review', 'interview scheduled', 'approved', 'rejected'];

  const handleStatusChange = (appId, newStatus) => {
    setApplications(applications.map(app => 
      app.id === appId ? { ...app, status: newStatus } : app
    ));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-purple-100 p-3 rounded-lg">
          <FileText size={32} className="text-purple-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Applications</h2>
          <p className="text-gray-600">Review and manage job applications</p>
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Candidate</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">University</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CGPA</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applied Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredApplications.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <User size={20} className="text-purple-600" />
                      </div>
                      <div className="ml-3">
                        <div className="font-medium text-gray-900">{app.name}</div>
                        <div className="text-sm text-gray-500">{app.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.position}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.university}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.cgpa}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{new Date(app.appliedDate).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={app.status.toLowerCase()}>
                      {app.status}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedApplication(app)}
                        className="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium transition-colors"
                      >
                        <Eye size={16} />
                        View
                      </button>
                      {app.status === 'Under Review' && (
                        <button
                          onClick={() => handleStatusChange(app.id, 'Interview Scheduled')}
                          className="text-green-600 hover:text-green-800 text-sm font-medium"
                        >
                          Schedule Interview
                        </button>
                      )}
                    </div>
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

      {/* Application Detail Modal */}
      {selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Application Details</h3>
              <button onClick={() => setSelectedApplication(null)} className="text-gray-500 hover:text-gray-700">
                <XCircle size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="font-semibold text-gray-900">{selectedApplication.name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <Mail size={16} className="text-gray-400" />
                    {selectedApplication.email}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <Phone size={16} className="text-gray-400" />
                    {selectedApplication.phone}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">University</p>
                  <p className="font-semibold text-gray-900">{selectedApplication.university}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Branch</p>
                  <p className="font-semibold text-gray-900">{selectedApplication.branch}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">CGPA</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <Award size={16} className="text-yellow-500" />
                    {selectedApplication.cgpa} / 10
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
                  <Code size={16} />
                  Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedApplication.skills.map((skill, idx) => (
                    <Badge key={idx}>{skill}</Badge>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
                  <FileText size={16} />
                  Resume
                </p>
                <a
                  href={selectedApplication.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                >
                  <Download size={16} />
                  Download Resume
                </a>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => handleStatusChange(selectedApplication.id, 'Interview Scheduled')}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Calendar size={20} />
                  Schedule Interview
                </button>
                <button
                  onClick={() => handleStatusChange(selectedApplication.id, 'Rejected')}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <XCircle size={20} />
                  Reject Application
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Candidate Pool Component
const CandidatePool = () => {
  const [candidates, setCandidates] = useState(MOCK_APPLICATIONS);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBranch, setFilterBranch] = useState("all");

  const branches = [...new Set(candidates.map(c => c.branch))];

  const filteredCandidates = candidates.filter(candidate => {
    const matchesSearch = candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         candidate.university.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = filterBranch === "all" || candidate.branch === filterBranch;
    return matchesSearch && matchesBranch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-green-100 p-3 rounded-lg">
          <Users size={32} className="text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Candidate Pool</h2>
          <p className="text-gray-600">Browse and discover talented candidates</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by name or university..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-3">
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Branches</option>
              {branches.map(branch => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Candidate Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCandidates.map((candidate) => (
          <div key={candidate.id} className="bg-white rounded-xl border shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <User size={24} className="text-purple-600" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{candidate.name}</h3>
                  <p className="text-sm text-gray-600">{candidate.university}</p>
                </div>
              </div>
              <Badge variant={candidate.status.toLowerCase()}>{candidate.status}</Badge>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <GraduationCap size={16} />
                {candidate.branch} • Year {candidate.year}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Award size={16} />
                CGPA: {candidate.cgpa}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Mail size={16} />
                {candidate.email}
              </div>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-2">Skills:</p>
              <div className="flex flex-wrap gap-1">
                {candidate.skills.slice(0, 3).map((skill, idx) => (
                  <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                    {skill}
                  </span>
                ))}
                {candidate.skills.length > 3 && (
                  <span className="text-xs text-gray-500">+{candidate.skills.length - 3} more</span>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors">
                <Eye size={16} />
                View Profile
              </button>
              <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors">
                <Send size={16} />
                Contact
              </button>
            </div>
          </div>
        ))}

        {filteredCandidates.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-500">
            No candidates found matching your criteria
          </div>
        )}
      </div>
    </div>
  );
};

// Analytics Component
const Analytics = () => {
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Total Applications</p>
          <h3 className="text-3xl font-bold text-gray-800">156</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Interview Rate</p>
          <h3 className="text-3xl font-bold text-green-600">25%</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Hiring Success Rate</p>
          <h3 className="text-3xl font-bold text-blue-600">16.7%</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Avg Time to Hire</p>
          <h3 className="text-3xl font-bold text-purple-600">12 days</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Application Trend Over Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={APPLICATION_TREND}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <RechartsTooltip />
              <Line type="monotone" dataKey="applications" stroke="#3b82f6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Applications by Department</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={DEPARTMENT_STATS}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="department" />
              <YAxis />
              <RechartsTooltip />
              <Bar dataKey="applications" fill="#3b82f6" name="Applications" />
              <Bar dataKey="hired" fill="#10b981" name="Hired" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

// Main App Component
const Company = () => {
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

  const renderContent = () => {
    switch (currentRoute) {
      case '/dashboard':
        return <DashboardOverview />;
      case '/jobs':
        return <JobManagement />;
      case '/applications':
        return <Applications />;
      case '/candidates':
        return <CandidatePool />;
      case '/analytics':
        return <Analytics />;
      default:
        return <DashboardOverview />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar 
        collapsed={collapsed} 
        setCollapsed={setCollapsed} 
        currentRoute={currentRoute}
        setCurrentRoute={setCurrentRoute}
        onLogout={handleLogout}
      />
      <HeaderBar collapsed={collapsed} onLogout={handleLogout} />
      
      <main className={`${collapsed ? 'ml-20' : 'ml-64'} transition-all duration-300 pt-20 p-6`}>
        <div className="max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Company;



