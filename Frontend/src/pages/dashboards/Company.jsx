import { Award, BarChart3, Bell, Briefcase, Calendar, CheckCircle, ChevronDown, Clock, Code, DollarSign, Download, Eye, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, MapPin, Menu, Search, Target, TrendingUp, User, Users, X, XCircle, Building, UserCheck, Send, Plus, Edit, Trash2, Filter, Star, Phone, ExternalLink } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom';

// Import our modular components
import JobApplicationsList from '../../components/Applications/JobApplicationsList';
import JobApplicationsView from '../../components/Jobs/JobApplicationsView';
import Badge from '../../components/shared/Badge';
import Toast from '../../components/shared/Toast';

// All data now fetched from the database

// Badge and Toast components are now imported from shared components

// Sidebar Component
const Sidebar = ({ collapsed, setCollapsed, onLogout }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, route: '/company' },
    { id: 'jobs', label: 'Job Management', icon: Briefcase, route: '/company/jobs' },
    { id: 'applications', label: 'All Applications', icon: FileText, route: '/company/applications' },
    { id: 'job-applications', label: 'Job Applications', icon: Users, route: '/company/job-applications' },
    { id: 'candidates', label: 'Candidate Pool', icon: Users, route: '/company/candidates' },
    { id: 'analytics', label: 'Recruitment Analytics', icon: BarChart3, route: '/job-analytics' },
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
          const isActive = pathname === item.route;
          return (
            <div key={item.id} className="relative group">
              <button
                onClick={() => navigate(item.route)}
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
const HeaderBar = ({ collapsed, onLogout, recruiterData }) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className={`${collapsed ? 'ml-20' : 'ml-64'} transition-all duration-300 bg-white shadow-md fixed top-0 right-0 left-0 z-30`}>
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4 flex-1">
          <h1 className="text-2xl font-bold text-gray-800">
            {recruiterData?.company || 'Company Dashboard'}
          </h1>
          {recruiterData?.company && (
            <Badge variant="default" className="text-xs">Recruiter</Badge>
          )}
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
                {recruiterData?.company?.charAt(0) || 'C'}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-gray-900">{recruiterData?.name || 'Recruiter'}</p>
                <p className="text-xs text-gray-500">{recruiterData?.company || 'Company'}</p>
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
const DashboardOverview = ({ recruiterData }) => {
  const [stats, setStats] = useState([
    { label: 'Active Job Postings', value: '0', change: 'Loading...', icon: Briefcase, color: 'blue' },
    { label: 'Total Applications', value: '0', change: 'Loading...', icon: FileText, color: 'green' },
    { label: 'Pending Reviews', value: '0', change: 'Loading...', icon: Clock, color: 'yellow' },
    { label: 'Interviews Scheduled', value: '0', change: 'Loading...', icon: UserCheck, color: 'purple' },
  ]);
  const [recentApplications, setRecentApplications] = useState([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (recruiterData?._id) {
      fetchDashboardData();
    }
  }, [recruiterData]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch recruiter's jobs
      const jobsResponse = await fetch(`http://localhost:8000/api/jobs/recruiter/${recruiterData._id}`);
      const jobsData = await jobsResponse.json();

      // Count active jobs (verified and not pending)
      const activeJobs = jobsData.filter(job => job.verified && !job.pendingApproval).length;

      // Fetch all applications for this recruiter's jobs
      const allApplicationsPromises = jobsData.map(job => 
        fetch(`http://localhost:8000/api/applications/job/${job._id}`)
          .then(res => res.json())
          .catch(() => [])
      );

      const allApplicationsArrays = await Promise.all(allApplicationsPromises);
      const allApplications = allApplicationsArrays.flat();

      // Calculate stats
      const totalApplications = allApplications.length;
      const pendingReviews = allApplications.filter(app => ['applied', 'reviewed'].includes(app.status)).length;
      const interviewsScheduled = allApplications.filter(app => ['interviewed', 'shortlisted'].includes(app.status)).length;

      // Update stats
      setStats([
        { label: 'Active Job Postings', value: activeJobs.toString(), change: `${jobsData.length} total`, icon: Briefcase, color: 'blue' },
        { label: 'Total Applications', value: totalApplications.toString(), change: 'All time', icon: FileText, color: 'green' },
        { label: 'Pending Reviews', value: pendingReviews.toString(), change: 'Need attention', icon: Clock, color: 'yellow' },
        { label: 'Interviews Scheduled', value: interviewsScheduled.toString(), change: 'In progress', icon: UserCheck, color: 'purple' },
      ]);

      // Set recent applications (last 5)
      const sortedApplications = allApplications
        .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
        .slice(0, 5);
      setRecentApplications(sortedApplications);

      // Set upcoming interviews
      const interviews = allApplications.filter(app => 
        ['shortlisted', 'interviewed'].includes(app.status)
      ).slice(0, 5);
      setUpcomingInterviews(interviews);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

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
                  <p className="text-gray-500 text-sm mt-2">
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
            {recentApplications.length > 0 ? (
              recentApplications.map((app, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <User size={16} className="text-gray-400" />
                  <div className="flex-1">
                    <span className="text-sm text-gray-700 font-medium">{app.student?.name || 'Unknown'}</span>
                    <p className="text-xs text-gray-500">{app.job?.title || 'Unknown Position'}</p>
                  </div>
                  <Badge variant={app.status?.toLowerCase() || 'default'}>{app.status || 'Unknown'}</Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500">
                <FileText className="mx-auto h-8 w-8 text-gray-300 mb-2" />
                <p className="text-sm">No applications yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Candidates in Process</h3>
          <div className="space-y-3">
            {upcomingInterviews.length > 0 ? (
              upcomingInterviews.map((app, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Calendar size={16} className="text-blue-600" />
                    <div>
                      <span className="text-sm text-gray-700 font-medium">
                        {app.student?.name || 'Unknown'} - {app.job?.title || 'Unknown Position'}
                      </span>
                      <p className="text-xs text-gray-500">
                        Status: {app.status} - Applied {new Date(app.appliedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant={app.status?.toLowerCase() || 'default'}>{app.status}</Badge>
                </div>
              ))
            ) : (
              <div className="text-center py-4 text-gray-500">
                <Calendar className="mx-auto h-8 w-8 text-gray-300 mb-2" />
                <p className="text-sm">No candidates in process</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Job Management Component
const JobManagement = ({ recruiterData }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null); // Job being edited
  const [isEditMode, setIsEditMode] = useState(false); // Whether form is in edit mode
  const [selectedJob, setSelectedJob] = useState(null); // Job for details view
  const [toast, setToast] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (recruiterData?._id) {
      fetchRecruiterJobs();
    }
  }, [recruiterData]);

  const fetchRecruiterJobs = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:8000/api/jobs/recruiter/${recruiterData._id}`);
      const data = await response.json();
      
      if (response.ok) {
        setJobs(data);
      } else {
        console.error('Failed to fetch jobs:', data.error);
        setJobs([]);
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  // Job form state
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobSalary, setJobSalary] = useState('');
  const [jobEmploymentType, setJobEmploymentType] = useState('Full-time');
  const [jobBranch, setJobBranch] = useState(''); // Legacy field for backward compatibility
  const [jobEligibleBranches, setJobEligibleBranches] = useState([]); // New multiple branch selection
  const [jobTargetUniversity, setJobTargetUniversity] = useState('');
  const [jobSkills, setJobSkills] = useState(''); // comma separated
  const [submitting, setSubmitting] = useState(false);
  const [jobFile, setJobFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState(null);

  // Common branch options
  const branchOptions = [
    'Computer Science Engineering (CSE)',
    'Information Technology (IT)',
    'Electronics and Communication Engineering',
    'Electrical Engineering',
    'Mechanical Engineering',
    'Civil Engineering (CIVIL)',
    'Chemical Engineering (CHEM)',
    'Aerospace Engineering (AERO)',
    'Biotechnology (BT)',
    'Industrial Engineering (IE)',
    'All Branches'
  ];

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         job.location?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Map job status based on verification and pending flags
    let jobStatus = 'pending';
    if (job.verified) {
      jobStatus = 'active';
    } else if (job.rejectionReason) {
      jobStatus = 'rejected';
    } else if (job.pendingApproval) {
      jobStatus = 'pending';
    }
    
    const matchesStatus = filterStatus === "all" || jobStatus === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleCreateJob = () => {
    clearJobForm();
    setShowJobForm(true);
  };

  const handleEditJob = (job) => {
    setEditingJob(job);
    setIsEditMode(true);
    
    // Populate form with existing job data
    setJobTitle(job.title || '');
    setJobDescription(job.description || '');
    setJobLocation(job.location || '');
    setJobSalary(job.salaryRange || '');
    setJobEmploymentType(job.employmentType || 'Full-time');
    setJobBranch(job.branch || ''); // Legacy field
    setJobEligibleBranches(job.eligibleBranches || []);
    setJobTargetUniversity(job.targetUniversity || '');
    setJobSkills((job.skillsRequired || []).join(', '));
    setJobFile(null); // Reset file selection
    
    setShowJobForm(true);
  };

  const clearJobForm = () => {
    setJobTitle('');
    setJobDescription('');
    setJobLocation('');
    setJobSalary('');
    setJobEmploymentType('Full-time');
    setJobBranch('');
    setJobEligibleBranches([]);
    setJobTargetUniversity('');
    setJobSkills('');
    setJobFile(null);
    setEditingJob(null);
    setIsEditMode(false);
    setAnalyzing(false);
    setAnalysisResults(null);
  };

  const handleDeleteJob = async (job) => {
    if (!confirm('Are you sure you want to delete this job posting? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/api/jobs/${job._id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          recruiterId: recruiterData._id
        })
      });

      if (response.ok) {
        // Refresh jobs from server
        await fetchRecruiterJobs();
        setToast({ message: "Job posting deleted successfully!", type: "success" });
      } else {
        const data = await response.json();
        setToast({ message: data.error || "Failed to delete job posting", type: "error" });
      }
    } catch (error) {
      console.error('Error deleting job:', error);
      setToast({ message: "Error deleting job posting", type: "error" });
    }
  };

  const handleToggleStatus = (jobId) => {
    // This is a placeholder - in a real app, you'd implement job status toggle functionality
    // For now, just show a message that this would be implemented
    setToast({ message: "Job status toggle would be implemented here!", type: "info" });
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
              <h3 className="text-lg font-semibold">{isEditMode ? 'Edit Job Post' : 'Post a New Job'}</h3>
              <button onClick={() => {
                setShowJobForm(false);
                clearJobForm();
              }} className="text-gray-500 hover:text-gray-700">Close</button>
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
              <div>
                <label className="block text-sm text-gray-600 mb-2">Eligible Branches</label>
                <div className="border rounded p-3 max-h-48 overflow-y-auto bg-gray-50">
                  {branchOptions.map((branch) => (
                    <label key={branch} className="flex items-center mb-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={jobEligibleBranches.includes(branch)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            if (branch === 'All Branches') {
                              setJobEligibleBranches(['All Branches']);
                            } else {
                              const newBranches = jobEligibleBranches.filter(b => b !== 'All Branches');
                              setJobEligibleBranches([...newBranches, branch]);
                            }
                          } else {
                            setJobEligibleBranches(jobEligibleBranches.filter(b => b !== branch));
                          }
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">{branch}</span>
                    </label>
                  ))}
                </div>
                {jobEligibleBranches.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">Please select at least one branch</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-gray-600">Target University (optional)</label>
                <input value={jobTargetUniversity} onChange={e => setJobTargetUniversity(e.target.value)} className="w-full mt-1 p-2 border rounded" placeholder="e.g. IIT Bombay" />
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
                <label className="block text-sm text-gray-600">Job Description PDF (optional) - Auto skill extraction</label>
                <input 
                  type="file" 
                  accept="application/pdf" 
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      if (file.type !== 'application/pdf') {
                        setToast({ message: 'Only PDF files are allowed', type: 'error' });
                        e.target.value = '';
                        return;
                      }
                      if (file.size > 10 * 1024 * 1024) {
                        setToast({ message: 'File size must be less than 10MB', type: 'error' });
                        e.target.value = '';
                        return;
                      }
                    }
                    setJobFile(file);
                  }} 
                  className="w-full mt-1" 
                />
                <p className="text-xs text-gray-500 mt-1">
                  Upload a PDF job description for automatic skill and interest extraction
                </p>
                {analyzing && (
                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-blue-700 text-sm">
                    🔍 Analyzing job description for skills and interests...
                  </div>
                )}
              </div>

              {/* Analysis Results Display */}
              {analysisResults && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded">
                  <h4 className="text-sm font-medium text-green-800 mb-2">✅ Analysis Results</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="font-medium text-green-700">Skills Found: {analysisResults.skills?.totalSkillsFound || 0}</p>
                      <p className="text-green-600">Top Skills: {analysisResults.skills?.allSkills?.slice(0, 3).join(', ') || 'None'}</p>
                    </div>
                    <div>
                      <p className="font-medium text-green-700">Interests Found: {analysisResults.interests?.technicalInterests?.length || 0}</p>
                      <p className="text-green-600">Top Interests: {analysisResults.interests?.technicalInterests?.slice(0, 3).map(i => i.name).join(', ') || 'None'}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                {/* Preview Analysis Button */}
                {(jobFile || (jobTitle && jobDescription)) && !analysisResults && (
                  <button
                    onClick={async () => {
                      if (!jobTitle) { setToast({ message: 'Job title is required for analysis', type: 'error' }); return; }
                      setAnalyzing(true);
                      try {
                        const formData = new FormData();
                        if (jobFile) {
                          formData.append('job_file', jobFile);
                        } else {
                          formData.append('job_title', jobTitle);
                          formData.append('job_description', jobDescription);
                        }

                        const res = await fetch('http://localhost:8001/analyze-job-description', {
                          method: 'POST',
                          body: formData
                        });

                        if (!res.ok) throw new Error('Analysis failed');
                        const analysisData = await res.json();
                        setAnalysisResults(analysisData);
                        setToast({ message: 'Job analysis completed successfully!', type: 'success' });
                      } catch (err) {
                        setToast({ message: 'Analysis failed: ' + err.message, type: 'error' });
                      } finally {
                        setAnalyzing(false);
                      }
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded"
                    disabled={analyzing}
                  >
                    {analyzing ? '🔍 Analyzing...' : '🔍 Preview Analysis'}
                  </button>
                )}

                <button
                  onClick={async () => {
                    // Submit job (create or update)
                    if (!jobTitle) { setToast({ message: 'Title is required', type: 'error' }); return; }
                    if (jobEligibleBranches.length === 0) { setToast({ message: 'Please select at least one eligible branch', type: 'error' }); return; }
                    setSubmitting(true);
                    if (jobFile || jobDescription) {
                      setAnalyzing(true);
                    }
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
                      formData.append('branch', jobBranch); // Legacy field for backward compatibility
                      formData.append('eligibleBranches', JSON.stringify(jobEligibleBranches));
                      formData.append('targetUniversity', jobTargetUniversity);
                      formData.append('skillsRequired', JSON.stringify(jobSkills ? jobSkills.split(',').map(s => s.trim()).filter(Boolean) : []));
                      if (jobFile) formData.append('jobDescriptionFile', jobFile, jobFile.name);

                      let res;
                      if (isEditMode && editingJob) {
                        // Update existing job
                        res = await fetch(`http://localhost:8000/api/jobs/${editingJob._id}`, {
                          method: 'PUT',
                          body: formData
                        });
                        if (!res.ok) throw new Error('Failed to update job');
                        // Refresh all jobs from server to get updated data
                        await fetchRecruiterJobs();
                        setToast({ message: 'Job updated successfully and pending re-approval', type: 'success' });
                      } else {
                        // Create new job with integrated analysis
                        res = await fetch('http://localhost:8000/api/jobs/create-with-analysis', {
                          method: 'POST',
                          body: formData
                        });
                        if (!res.ok) {
                          const errorData = await res.json();
                          throw new Error(errorData.error || 'Failed to create job');
                        }
                        
                        const responseData = await res.json();
                        console.log('Job creation response:', responseData);
                        
                        // Store analysis results for display
                        if (responseData.analysisCompleted && responseData.analysis) {
                          setAnalysisResults(responseData.analysis);
                        }
                        
                        // Refresh all jobs from server to get the new job
                        await fetchRecruiterJobs();
                        
                        // Enhanced success message based on analysis results
                        let message = 'Job posted and pending university approval';
                        if (responseData.analysisCompleted) {
                          message += `\n✅ Skill analysis completed: ${responseData.extractedSkills || 0} skills and ${responseData.extractedInterests || 0} interests extracted`;
                        }
                        setToast({ message, type: 'success' });
                      }
                      
                      setShowJobForm(false);
                      clearJobForm();
                    } catch (err) {
                      console.error('job submission error', err);
                      setToast({ message: `Error ${isEditMode ? 'updating' : 'posting'} job`, type: 'error' });
                    } finally {
                      setSubmitting(false);
                      setAnalyzing(false);
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
                  disabled={submitting}
                >
                  {submitting ? (
                    analyzing ? 'Analyzing & Posting...' : (isEditMode ? 'Updating...' : 'Posting...')
                  ) : (
                    isEditMode ? 'Update Job & Request Re-approval' : 'Post Job & Request Approval'
                  )}
                </button>
                <button onClick={() => {
                  setShowJobForm(false);
                  clearJobForm();
                }} className="bg-gray-200 px-4 py-2 rounded">Cancel</button>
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
                <div className="flex flex-wrap gap-2 mb-3">
                  {(job.mandatorySkills || job.skillsRequired || []).slice(0, 3).map((skill, idx) => (
                    <Badge key={idx}>{skill}</Badge>
                  ))}
                  {((job.mandatorySkills || job.skillsRequired) && (job.mandatorySkills || job.skillsRequired).length > 3) && (
                    <span className="text-xs text-gray-500">+{(job.mandatorySkills || job.skillsRequired).length - 3} more</span>
                  )}
                </div>
                {(job.eligibleBranches && job.eligibleBranches.length > 0) && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-500 mb-1">Eligible Branches:</p>
                    <div className="flex flex-wrap gap-1">
                      {job.eligibleBranches.slice(0, 2).map((branch, idx) => (
                        <Badge key={idx} variant="secondary">{branch}</Badge>
                      ))}
                      {job.eligibleBranches.length > 2 && (
                        <span className="text-xs text-gray-500">+{job.eligibleBranches.length - 2} more</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                {/* derive status from backend fields */}
                <Badge variant={job.pendingApproval ? 'pending' : (job.verified ? 'approved' : (job.rejectedAt ? 'rejected' : 'default'))}>
                  {job.pendingApproval ? 'Pending' : (job.verified ? 'Approved' : (job.rejectedAt ? 'Rejected' : 'Unknown'))}
                </Badge>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditJob(job)}
                    className="text-green-600 hover:text-green-800 text-sm font-medium flex items-center gap-1"
                  >
                    <Edit size={14} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleToggleStatus(job._id)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    {job.verified ? 'Close' : 'Reopen'}
                  </button>
                  <button
                    onClick={() => handleDeleteJob(job)}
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
              <button 
                onClick={() => setSelectedJob(job)}
                className="text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium transition-colors"
              >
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

      {/* Job Details Modal */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-xl">
              <h3 className="text-xl font-bold text-gray-900">Job Details</h3>
              <button 
                onClick={() => setSelectedJob(null)} 
                className="text-gray-500 hover:text-gray-700"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Job Header */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedJob.title}</h2>
                <div className="flex items-center gap-4 text-gray-600">
                  <span className="flex items-center gap-2">
                    <Building size={16} />
                    {recruiterData?.company}
                  </span>
                  <span className="flex items-center gap-2">
                    <MapPin size={16} />
                    {selectedJob.location || 'Not specified'}
                  </span>
                  <Badge variant={selectedJob.pendingApproval ? 'pending' : (selectedJob.verified ? 'approved' : (selectedJob.rejectedAt ? 'rejected' : 'default'))}>
                    {selectedJob.pendingApproval ? 'Pending' : (selectedJob.verified ? 'Approved' : (selectedJob.rejectedAt ? 'Rejected' : 'Unknown'))}
                  </Badge>
                </div>
              </div>

              {/* Job Description */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Job Description</h3>
                <p className="text-gray-600 whitespace-pre-line">{selectedJob.description}</p>
              </div>

              {/* Job Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Employment Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Employment Type:</span>
                      <span className="font-medium">{selectedJob.employmentType || 'Not specified'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Salary Range:</span>
                      <span className="font-medium">{selectedJob.salaryRange || 'Not specified'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Posted Date:</span>
                      <span className="font-medium">{new Date(selectedJob.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Eligibility</h3>
                  <div className="space-y-2 text-sm">
                    {selectedJob.eligibleBranches && selectedJob.eligibleBranches.length > 0 && (
                      <div>
                        <span className="text-gray-500">Eligible Branches:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedJob.eligibleBranches.map((branch, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {branch}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {selectedJob.targetUniversity && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Target University:</span>
                        <span className="font-medium">{selectedJob.targetUniversity}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Required Skills */}
              {selectedJob.skillsRequired && selectedJob.skillsRequired.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Required Skills ({selectedJob.skillsRequired.length})</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedJob.skillsRequired.map((skill, index) => (
                      <Badge key={index} variant="default" className="bg-blue-100 text-blue-800">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Required Interests */}
              {selectedJob.interestsRequired && selectedJob.interestsRequired.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Required Interests ({selectedJob.interestsRequired.length})</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedJob.interestsRequired.map((interest, index) => (
                      <Badge key={index} variant="default" className="bg-green-100 text-green-800">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Analysis Results */}
              {selectedJob.jobAnalysis && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">AI Analysis Results</h3>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                    {selectedJob.jobAnalysis.skills && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          Skills Analysis ({selectedJob.jobAnalysis.skills.totalSkillsFound || 0} skills found)
                        </h4>
                        {selectedJob.jobAnalysis.skills.skillsByCategory && Object.keys(selectedJob.jobAnalysis.skills.skillsByCategory).length > 0 && (
                          <div className="space-y-2">
                            {Object.entries(selectedJob.jobAnalysis.skills.skillsByCategory).map(([category, skills]) => (
                              <div key={category} className="text-xs">
                                <span className="font-medium text-gray-600 capitalize">{category}:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {skills.map((skillObj, idx) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      {typeof skillObj === 'string' ? skillObj : skillObj.name}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    
                    {selectedJob.jobAnalysis.interests && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Interest Analysis</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          {selectedJob.jobAnalysis.interests.technicalInterests && selectedJob.jobAnalysis.interests.technicalInterests.length > 0 && (
                            <div>
                              <span className="font-medium text-gray-600">Technical Interests:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {selectedJob.jobAnalysis.interests.technicalInterests.map((interest, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs bg-purple-50 text-purple-700">
                                    {interest.name}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {selectedJob.jobAnalysis.interests.domainInterests && selectedJob.jobAnalysis.interests.domainInterests.length > 0 && (
                            <div>
                              <span className="font-medium text-gray-600">Domain Interests:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {selectedJob.jobAnalysis.interests.domainInterests.map((interest, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs bg-orange-50 text-orange-700">
                                    {interest.name}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Job Description File */}
              {selectedJob.jobDescriptionFile && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Attachments</h3>
                  <a 
                    href={selectedJob.jobDescriptionFile} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                  >
                    <FileText size={16} />
                    Download Job Description (PDF)
                  </a>
                </div>
              )}

              {/* Rejection Reason */}
              {selectedJob.rejectionReason && (
                <div>
                  <h3 className="font-semibold text-red-900 mb-2">Rejection Reason</h3>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-red-700 text-sm">{selectedJob.rejectionReason}</p>
                    {selectedJob.rejectedAt && (
                      <p className="text-red-600 text-xs mt-1">
                        Rejected on: {new Date(selectedJob.rejectedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

// Applications Component
const Applications = ({ recruiterData }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedApplication, setSelectedApplication] = useState(null);

  useEffect(() => {
    if (recruiterData?._id) {
      fetchAllApplications();
    }
  }, [recruiterData]);

  const fetchAllApplications = async () => {
    try {
      setLoading(true);

      // First fetch all jobs by this recruiter
      const jobsResponse = await fetch(`http://localhost:8000/api/jobs/recruiter/${recruiterData._id}`);
      const jobsData = await jobsResponse.json();

      // Then fetch applications for all these jobs
      const allApplicationsPromises = jobsData.map(job => 
        fetch(`http://localhost:8000/api/applications/job/${job._id}`)
          .then(res => res.json())
          .catch(() => [])
      );

      const allApplicationsArrays = await Promise.all(allApplicationsPromises);
      const allApplications = allApplicationsArrays.flat();

      setApplications(allApplications);
    } catch (error) {
      console.error('Error fetching applications:', error);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredApplications = applications.filter(app => 
    filterStatus === "all" || app.status?.toLowerCase() === filterStatus.toLowerCase()
  );

  const statuses = ['all', 'applied', 'reviewed', 'shortlisted', 'interviewed', 'accepted', 'rejected'];

  const handleStatusChange = async (appId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:8000/api/applications/${appId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus,
          recruiterId: recruiterData._id
        })
      });

      if (response.ok) {
        setApplications(applications.map(app => 
          app._id === appId ? { ...app, status: newStatus } : app
        ));
      } else {
        console.error('Failed to update application status');
      }
    } catch (error) {
      console.error('Error updating application status:', error);
    }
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

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        /* Applications Table */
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
                {filteredApplications.length > 0 ? (
                  filteredApplications.map((app) => (
                    <tr key={app._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                            <User size={20} className="text-purple-600" />
                          </div>
                          <div className="ml-3">
                            <div className="font-medium text-gray-900">{app.student?.name || 'Unknown'}</div>
                            <div className="text-sm text-gray-500">{app.student?.email || 'No email'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.job?.title || 'Unknown Position'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.student?.university || 'Unknown'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-700">{app.student?.cgpa || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-gray-700">{new Date(app.appliedAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant={app.status?.toLowerCase() || 'default'}>
                          {app.status || 'Unknown'}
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
                          {app.status === 'applied' && (
                            <button
                              onClick={() => handleStatusChange(app._id, 'reviewed')}
                              className="text-green-600 hover:text-green-800 text-sm font-medium"
                            >
                              Review
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-gray-500">
                      No applications found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
                  <p className="font-semibold text-gray-900">{selectedApplication.student?.name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <Mail size={16} className="text-gray-400" />
                    {selectedApplication.student?.email || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <Phone size={16} className="text-gray-400" />
                    {selectedApplication.student?.phone || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">University</p>
                  <p className="font-semibold text-gray-900">{selectedApplication.student?.university || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Branch</p>
                  <p className="font-semibold text-gray-900">{selectedApplication.student?.branch || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">CGPA</p>
                  <p className="font-semibold text-gray-900 flex items-center gap-2">
                    <Award size={16} className="text-yellow-500" />
                    {selectedApplication.student?.cgpa || 'N/A'} / 10
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
                  <Code size={16} />
                  Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedApplication.student?.resumeSkills && selectedApplication.student.resumeSkills.length > 0 ? (
                    selectedApplication.student.resumeSkills.map((skill, idx) => (
                      <Badge key={idx}>{skill}</Badge>
                    ))
                  ) : (
                    <span className="text-gray-500 text-sm">No skills listed</span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
                  <FileText size={16} />
                  Resume
                </p>
                {selectedApplication.student?.resumeFile ? (
                  <a
                    href={`http://localhost:8000/uploads/resumes/${selectedApplication.student.resumeFile}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
                  >
                    <Download size={16} />
                    Download Resume
                  </a>
                ) : (
                  <span className="text-gray-500 text-sm">No resume uploaded</span>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => handleStatusChange(selectedApplication._id, 'interviewed')}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Calendar size={20} />
                  Schedule Interview
                </button>
                <button
                  onClick={() => handleStatusChange(selectedApplication._id, 'rejected')}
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
const CandidatePool = ({ recruiterData }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBranch, setFilterBranch] = useState("all");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (recruiterData?._id) {
      fetchApplications();
    }
  }, [recruiterData]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`http://localhost:8000/api/applications/recruiter/${recruiterData._id}`);
      const data = await response.json();
      
      if (response.ok) {
        setApplications(data);
      } else {
        console.error('Failed to fetch applications:', data.error);
        setError(data.error || 'Failed to fetch applications');
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  // Extract unique candidates from applications
  const candidates = applications.map(app => ({
    id: app.student._id,
    name: app.student.name,
    email: app.student.email,
    university: app.student.university,
    branch: app.student.branch,
    year: app.student.year,
    cgpa: app.student.cgpa,
    skills: app.student.resumeSkills || [],
    status: app.student.verified ? 'Verified' : 'Pending',
    applicationStatus: app.status,
    appliedAt: app.appliedAt,
    jobTitle: app.job.title,
    phone: app.student.phone,
    linkedInId: app.student.linkedInId,
    githubId: app.student.githubId,
    placementStatus: app.student.placementStatus
  }));

  // Remove duplicates (same student applying to multiple jobs)
  const uniqueCandidates = candidates.reduce((acc, current) => {
    const existing = acc.find(item => item.id === current.id);
    if (!existing) {
      acc.push(current);
    }
    return acc;
  }, []);

  const branches = [...new Set(uniqueCandidates.map(c => c.branch).filter(Boolean))];

  const filteredCandidates = uniqueCandidates.filter(candidate => {
    const matchesSearch = candidate.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         candidate.university?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         candidate.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = filterBranch === "all" || candidate.branch === filterBranch;
    return matchesSearch && matchesBranch;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-green-100 p-3 rounded-lg">
            <Users size={32} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Candidate Pool</h2>
            <p className="text-gray-600">Loading candidates...</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading candidate applications...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="bg-green-100 p-3 rounded-lg">
            <Users size={32} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Candidate Pool</h2>
            <p className="text-gray-600">Error loading candidates</p>
          </div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-800">{error}</p>
          <button 
            onClick={fetchApplications}
            className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-green-100 p-3 rounded-lg">
          <Users size={32} className="text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Candidate Pool</h2>
          <p className="text-gray-600">
            Browse and discover talented candidates ({uniqueCandidates.length} total)
          </p>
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
                {candidate.branch || 'N/A'} • Year {candidate.year || 'N/A'}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Award size={16} />
                CGPA: {candidate.cgpa || 'N/A'}
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Mail size={16} />
                {candidate.email || 'N/A'}
              </div>
              {candidate.placementStatus && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Badge variant={candidate.placementStatus === 'Placed' ? 'approved' : 'pending'}>
                    {candidate.placementStatus}
                  </Badge>
                </div>
              )}
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-500 mb-2">Skills:</p>
              <div className="flex flex-wrap gap-1">
                {candidate.skills && candidate.skills.length > 0 ? (
                  <>
                    {candidate.skills.slice(0, 3).map((skill, idx) => (
                      <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                        {skill}
                      </span>
                    ))}
                    {candidate.skills.length > 3 && (
                      <span className="text-xs text-gray-500">+{candidate.skills.length - 3} more</span>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-gray-500">No skills listed</span>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button 
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                onClick={() => window.open(`mailto:${candidate.email}`, '_blank')}
              >
                <Eye size={16} />
                View Profile
              </button>
              {candidate.linkedInId && (
                <button 
                  className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                  onClick={() => window.open(`https://linkedin.com/in/${candidate.linkedInId}`, '_blank')}
                  title="LinkedIn Profile"
                >
                  <ExternalLink size={16} />
                </button>
              )}
              {candidate.githubId && (
                <button 
                  className="bg-gray-700 hover:bg-gray-800 text-white px-3 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                  onClick={() => window.open(`https://github.com/${candidate.githubId}`, '_blank')}
                  title="GitHub Profile"
                >
                  <ExternalLink size={16} />
                </button>
              )}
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
const Analytics = ({ recruiterData }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-green-100 p-3 rounded-lg">
          <BarChart3 size={32} className="text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Recruitment Analytics</h2>
          <p className="text-gray-600">Insights and metrics for your hiring process</p>
        </div>
      </div>

      {/* Coming Soon */}
      <div className="bg-white rounded-xl shadow-md p-12 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="h-8 w-8 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Analytics Coming Soon</h3>
        <p className="text-gray-600 max-w-md mx-auto">
          We're working on comprehensive analytics to help you understand your recruitment performance, 
          including application trends, conversion rates, and hiring metrics.
        </p>
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Preview features:</strong> Application analytics, Candidate pipeline metrics, 
            Time-to-hire tracking, Success rate analysis
          </p>
        </div>
      </div>
    </div>
  );
};

// Main App Component
const Company = () => {
  const [collapsed, setCollapsed] = useState(false);
  // Removed currentRoute state as we now use React Router
  const [recruiterData, setRecruiterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.uid) {
      fetchRecruiterData();
    }
  }, [user]);

  const fetchRecruiterData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`http://localhost:8000/api/recruiters/uid/${user.uid}`);
      const data = await response.json();
      
      if (response.ok) {
        setRecruiterData(data);
      } else {
        console.error('Failed to fetch recruiter data:', data.error);
        setError(data.error || 'Failed to fetch recruiter data');
      }
    } catch (error) {
      console.error('Error fetching recruiter data:', error);
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  // Route components are now handled by React Router

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading company dashboard...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Company Dashboard</h2>
          <p className="text-gray-600">Please wait while we fetch your data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Building className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Dashboard</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="flex gap-3 justify-center">
            <button 
              onClick={fetchRecruiterData}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Retry
            </button>
            <button 
              onClick={handleLogout}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!recruiterData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Building className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Company Profile Not Found</h2>
          <p className="text-gray-600 mb-4">Please contact support to set up your company profile.</p>
          <button 
            onClick={handleLogout}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar 
        collapsed={collapsed} 
        setCollapsed={setCollapsed} 
        onLogout={handleLogout}
      />
      <HeaderBar collapsed={collapsed} onLogout={handleLogout} recruiterData={recruiterData} />
      
      <main className={`${collapsed ? 'ml-20' : 'ml-64'} transition-all duration-300 pt-20 p-6`}>
        <div className="max-w-7xl mx-auto">
          <Routes>
            <Route index element={<DashboardOverview recruiterData={recruiterData} />} />
            <Route path="jobs" element={<JobManagement recruiterData={recruiterData} />} />
            <Route path="applications" element={<Applications recruiterData={recruiterData} />} />
            <Route path="job-applications" element={<JobApplicationsView recruiter={recruiterData} />} />
            <Route path="candidates" element={<CandidatePool recruiterData={recruiterData} />} />
            <Route path="analytics" element={<Analytics recruiterData={recruiterData} />} />
            <Route path="*" element={<Navigate to="/company" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default Company;



