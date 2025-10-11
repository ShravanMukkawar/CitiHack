import { Award, BarChart3, Bell, Briefcase, Calendar, CheckCircle, ChevronDown, Clock, Code, DollarSign, Download, Eye, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, MapPin, Menu, Search, Target, TrendingUp, User, Users, X, XCircle } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
const mockJobs = [
  {
    id: 2,
    title: "Data Analyst",
    company: "Analytics Corp",
    postedOn: "2025-10-05",
    status: "pending",
    description: "Join our data team to extract insights from complex datasets and drive business decisions.",
    mandatorySkills: ["Python", "SQL", "Excel"],
    importantSkills: ["Tableau", "Power BI", "Statistics"],
    niceToHaveSkills: ["Machine Learning", "R", "Spark"],
    location: "Mumbai, India",
    salary: "₹6-10 LPA",
    experience: "0-1 years",
    type: "Full-time",
    openings: 3,
    eligibilityBranch: ["ECE"],
    eligibilityYear: [2024, 2025] 
  },
  {
    id: 3,
    title: "Frontend Developer",
    company: "Digital Solutions Inc",
    postedOn: "2025-09-28",
    status: "approved",
    description: "Create beautiful and responsive user interfaces for our web applications.",
    mandatorySkills: ["HTML", "CSS", "JavaScript"],
    importantSkills: ["React", "Tailwind CSS", "Git"],
    niceToHaveSkills: ["Next.js", "TypeScript", "Figma"],
    location: "Pune, India",
    salary: "₹5-8 LPA",
    experience: "0-2 years",
    type: "Full-time",
    openings: 2,
    eligibilityBranch: ["CSE", "IT"],
    eligibilityYear: [2024, 2025] 
  }
];

const PLACEMENT_TREND = [
  { month: 'Jan', placements: 15 },
  { month: 'Feb', placements: 22 },
  { month: 'Mar', placements: 28 },
  { month: 'Apr', placements: 35 },
  { month: 'May', placements: 42 },
  { month: 'Jun', placements: 38 },
  { month: 'Jul', placements: 45 },
  { month: 'Aug', placements: 52 },
  { month: 'Sep', placements: 48 },
  { month: 'Oct', placements: 55 },
];

const BRANCH_DISTRIBUTION = [
  { branch: 'CSE', placed: 45, total: 60 },
  { branch: 'ECE', placed: 32, total: 50 },
  { branch: 'MECH', placed: 18, total: 40 },
  { branch: 'IT', placed: 38, total: 45 },
  { branch: 'CIVIL', placed: 12, total: 35 },
];

// Badge Component
const Badge = ({ children, variant = "default" }) => {
  const variants = {
    default: "bg-gray-100 text-gray-800",
    pending: "bg-yellow-100 text-yellow-800",
    verified: "bg-green-100 text-green-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800"
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${variants[variant] || variants.default}`}>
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
    { id: 'students', label: 'Student Verification', icon: GraduationCap, route: '/verify/students' },
    { id: 'jobs', label: 'Job Verification', icon: Briefcase, route: '/verify/jobs' },
    { id: 'analytics', label: 'Analytics Dashboard', icon: BarChart3, route: '/analytics' },
    { id: 'progress', label: 'Student Placement Progress', icon: Users, route: '/students' },
  ];

  useEffect(() => {
    const savedState = localStorage.getItem('sidebarCollapsed');
    if (savedState !== null) {
      setCollapsed(JSON.parse(savedState));
    }
  }, [setCollapsed]);

  const toggleSidebar = () => {
    const newState = !collapsed;
    setCollapsed(newState);
    localStorage.setItem('sidebarCollapsed', JSON.stringify(newState));
  };

  return (
    <div className={`${collapsed ? 'w-20' : 'w-64'} bg-gradient-to-b from-blue-600 to-blue-800 text-white h-screen fixed left-0 top-0 transition-all duration-300 flex flex-col z-40`}>
      <div className="p-4 flex items-center justify-between border-b border-blue-500">
        {!collapsed && <h2 className="text-xl font-bold">TPO Portal</h2>}
        <button onClick={toggleSidebar} className="p-2 hover:bg-blue-700 rounded-lg transition-colors">
          {collapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentRoute === item.route;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentRoute(item.route)}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-700 transition-all ${
                isActive ? 'bg-blue-700 border-l-4 border-white' : ''
              }`}
            >
              <Icon size={20} />
              {!collapsed && <span className="ml-2 text-sm">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t">
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-blue-700 rounded-lg">
          <LogOut size={18} />
          {!collapsed && <span className="ml-2">Logout</span>}
        </button>
      </div>
    </div>
  );
};

// Dashboard Overview Component
const DashboardOverview = () => {
  const stats = [
    { label: 'Total Students', value: '245', change: '+12%', icon: Users, color: 'blue' },
    { label: 'Verified Students', value: '198', change: '+8%', icon: CheckCircle, color: 'green' },
    { label: 'Active Jobs', value: '24', change: '+5%', icon: Briefcase, color: 'purple' },
    { label: 'Placement Rate', value: '78%', change: '+3%', icon: TrendingUp, color: 'orange' },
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
          <h3 className="text-lg font-semibold mb-4">Recent Activities</h3>
          <div className="space-y-3">
            {['New job posted by Google', 'Student Rahul Sharma verified', 'Amazon job approved', 'Placement drive scheduled'].map((activity, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Clock size={16} className="text-gray-400" />
                <span className="text-sm text-gray-700">{activity}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Pending Actions</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
              <span className="text-sm text-gray-700">Students awaiting verification</span>
              <span className="bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-semibold">5</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <span className="text-sm text-gray-700">Jobs awaiting approval</span>
              <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-semibold">3</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-gray-700">Upcoming interviews</span>
              <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold">8</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Simple HeaderBar Component
const HeaderBar = ({ collapsed, onLogout }) => {
  return (
    <header className={`fixed top-0 left-0 right-0 transition-all duration-300 bg-white border-b z-30 ${collapsed ? 'pl-20' : 'pl-64'}`}>
      <div className="h-16 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div className="text-lg font-semibold">TPO Dashboard</div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:block">
            <input
              type="text"
              placeholder="Search students, jobs..."
              className="border rounded-lg px-3 py-2 w-64 text-sm"
            />
          </div>
          <button className="p-2 rounded-md hover:bg-gray-100"><Bell size={18} /></button>
          <button onClick={onLogout} className="p-2 rounded-md hover:bg-gray-100 flex items-center gap-2">
            <LogOut size={16} />
            <span className="hidden sm:inline text-sm">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

// Student Detail Modal
const StudentDetailModal = ({ student, onClose, onApprove, onReject }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-900">Student Profile Details</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <XCircle size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Full Name</p>
              <p className="font-semibold text-gray-900">{student.name}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-semibold text-gray-900 flex items-center gap-2">
                <Mail size={16} className="text-gray-400" />
                {student.email}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Branch</p>
              <p className="font-semibold text-gray-900">{student.branch}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Graduation Year</p>
              <p className="font-semibold text-gray-900">{student.year}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">GPA</p>
              <p className="font-semibold text-gray-900 flex items-center gap-2">
                <Award size={16} className="text-yellow-500" />
                {student.gpa} / 10
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Phone</p>
              <p className="font-semibold text-gray-900">{student.phone}</p>
            </div>
          </div>

          {/* Skills */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <Code size={16} />
              Skills
            </p>
            <div className="flex flex-wrap gap-2">
              {student.skills && student.skills.length > 0 ? (
                student.skills.map((skill, idx) => (
                  <Badge key={idx}>{skill}</Badge>
                ))
              ) : (
                <div className="text-sm text-gray-500">No skills listed</div>
              )}
            </div>
          </div>

          {/* Projects */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <Target size={16} />
              Projects
            </p>
            <ul className="list-disc list-inside space-y-1">
              {student.projects && student.projects.length > 0 ? (
                student.projects.map((project, idx) => (
                  <li key={idx} className="text-gray-700">{project}</li>
                ))
              ) : (
                <li className="text-sm text-gray-500">No projects listed</li>
              )}
            </ul>
          </div>

          {/* Certifications */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <Award size={16} />
              Certifications
            </p>
            <ul className="list-disc list-inside space-y-1">
              {student.certifications && student.certifications.length > 0 ? (
                student.certifications.map((cert, idx) => (
                  <li key={idx} className="text-gray-700">{cert}</li>
                ))
              ) : (
                <li className="text-sm text-gray-500">No certifications listed</li>
              )}
            </ul>
          </div>

          {/* Resume and Socials */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <FileText size={16} />
              Resume
            </p>
            {student.resumeFile ? (
              <a
                href={`http://localhost:8000/api/students/${student.firebaseUid}/resume`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800"
              >
                <Download size={16} />
                Download Resume
              </a>
            ) : (
              <div className="text-sm text-gray-500">No resume uploaded</div>
            )}

            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-sm text-gray-500">LinkedIn</p>
                {student.linkedInId ? (
                  <a href={`https://www.linkedin.com/in/${student.linkedInId}`} target="_blank" rel="noreferrer" className="text-blue-600">{student.linkedInId}</a>
                ) : (
                  <div className="text-sm text-gray-500">Not provided</div>
                )}
              </div>
              <div>
                <p className="text-sm text-gray-500">GitHub</p>
                {student.githubId ? (
                  <a href={`https://github.com/${student.githubId}`} target="_blank" rel="noreferrer" className="text-blue-600">{student.githubId}</a>
                ) : (
                  <div className="text-sm text-gray-500">Not provided</div>
                )}
              </div>
            </div>
          </div>

          {/* Verification status & Actions */}
          <div className="pt-4">
            <p className="text-sm text-gray-500">Verification status</p>
            <div className="mt-1">
              {student.verified ? (
                <Badge variant="verified">Verified</Badge>
              ) : student.pendingVerification ? (
                <Badge variant="pending">Pending</Badge>
              ) : (
                <Badge variant="default">Not requested</Badge>
              )}
            </div>
            {student.verificationRequestedAt && (
              <div className="text-xs text-gray-400 mt-1">Requested on: {new Date(student.verificationRequestedAt).toLocaleString()}</div>
            )}

            {student.pendingVerification && (
              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => onApprove(student.firebaseUid)}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <CheckCircle size={20} />
                  Approve Student
                </button>
                <button
                  onClick={() => onReject(student.firebaseUid)}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <XCircle size={20} />
                  Reject Student
                </button>
              </div>
            )}
            {student.rejected && (
              <div className="mt-3 text-sm text-red-600">
                <div><strong>Rejected on:</strong> {student.rejectedAt ? new Date(student.rejectedAt).toLocaleString() : 'N/A'}</div>
                {student.rejectionReason && <div><strong>Reason:</strong> {student.rejectionReason}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Job Detail Modal
const JobDetailModal = ({ job, jobs, setJobs, onClose, onApprove, onReject}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-900">Job Posting Details</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <XCircle size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Info */}
          <div>
            <h4 className="text-2xl font-bold text-gray-900 mb-2">{job.title}</h4>
            <p className="text-lg text-gray-600 flex items-center gap-2">
              <Briefcase size={20} />
              {job.company}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-gray-700">
              <MapPin size={18} className="text-gray-400" />
              <span>{job.location}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <DollarSign size={18} className="text-gray-400" />
              <span>{job.salary}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <Calendar size={18} className="text-gray-400" />
              <span>Posted: {new Date(job.postedOn).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <Award size={18} className="text-gray-400" />
              <span>{job.experience}</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <p className="text-sm text-gray-500 mb-2 font-semibold">Job Description</p>
            <p className="text-gray-700 leading-relaxed">{job.description}</p>
          </div>

          {/* Skills */}
          <div>
            <p className="text-sm text-gray-500 mb-2 font-semibold flex items-center gap-2">
              <Target size={16} className="text-red-500" />
              Mandatory Skills
            </p>
            <div className="flex flex-wrap gap-2">
              {job.mandatorySkills.map((skill, idx) => (
                <Badge key={idx} variant="default">{skill}</Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-500 mb-2 font-semibold flex items-center gap-2">
              <Target size={16} className="text-blue-500" />
              Important Skills
            </p>
            <div className="flex flex-wrap gap-2">
              {job.importantSkills.map((skill, idx) => (
                <Badge key={idx}>{skill}</Badge>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-500 mb-2 font-semibold flex items-center gap-2">
              <Target size={16} className="text-green-500" />
              Nice to Have Skills
            </p>
            <div className="flex flex-wrap gap-2">
              {job.niceToHaveSkills.map((skill, idx) => (
                <Badge key={idx}>{skill}</Badge>
              ))}
            </div>
          </div>

          {/* Additional Info */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            <div>
              <p className="text-sm text-gray-500">Job Type</p>
              <p className="font-semibold text-gray-900">{job.type}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Openings</p>
              <p className="font-semibold text-gray-900">{job.openings} positions</p>
            </div>
          </div>

          {/* Eligibility Criteria */}
<div className="pt-4 border-t">
  <p className="text-sm text-gray-500 mb-2 font-semibold">Eligibility Criteria</p>
  <div className="grid grid-cols-2 gap-4">
    <div>
      <label className="text-sm text-gray-600">Eligible Branches</label>
      <select
        multiple
        className="w-full border border-gray-300 rounded-lg mt-1 p-2 focus:ring-2 focus:ring-blue-500"
        onChange={(e) => {
          const selected = Array.from(e.target.selectedOptions, o => o.value);
          setJobs(jobs.map(j => 
            j.id === job.id ? { ...j, eligibilityBranch: selected } : j
          ));
        }}
      >
        <option value="CSE">CSE</option>
        <option value="IT">IT</option>
        <option value="ECE">ECE</option>
        <option value="MECH">MECH</option>
        <option value="CIVIL">CIVIL</option>
      </select>
    </div>

    <div>
      <label className="text-sm text-gray-600">Eligible Years</label>
      <select
        multiple
        className="w-full border border-gray-300 rounded-lg mt-1 p-2 focus:ring-2 focus:ring-blue-500"
        onChange={(e) => {
          const selected = Array.from(e.target.selectedOptions, o => parseInt(o.value));
          setJobs(jobs.map(j => 
            j.id === job.id ? { ...j, eligibilityYear: selected } : j
          ));
        }}
      >
        <option value="2024">2024</option>
        <option value="2025">2025</option>
        <option value="2026">2026</option>
      </select>
    </div>
  </div>
</div>

          {/* Actions */}
          {job.status === "pending" && (
            <div className="flex gap-3 pt-4 border-t">
              <button
                onClick={() => onApprove(job.id)}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle size={20} />
                Approve Job
              </button>
              <button
                onClick={() => onReject(job.id)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <XCircle size={20} />
                Reject Job
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Student Verification Component
const StudentVerification = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [tpoId, setTpoId] = useState(null);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    (async () => {
      try {
        // Directly request verification requests for the logged-in TPO by Firebase UID
        if (!user || !user.uid) {
          console.warn('StudentVerification: no user.uid available yet');
          return;
        }
        console.debug('StudentVerification: fetching verification requests for tpo uid=', user.uid);
        setTpoId(user.uid);

        const reqRes = await fetch(`http://localhost:8000/api/tpos/${user.uid}/verification-requests`);
        if (!reqRes.ok) {
          console.error('Failed to load verification requests, status=', reqRes.status);
          setStudents([]);
          return;
        }
        const studentsData = await reqRes.json();
        console.debug('StudentVerification: received', Array.isArray(studentsData) ? studentsData.length : 'no data');
        if (mounted) setStudents(studentsData || []);
      } catch (err) {
        console.error('StudentVerification fetch error:', err);
        setStudents([]);
      }
    })();
    return () => { mounted = false; };
  }, [user]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBranch, setFilterBranch] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toast, setToast] = useState(null);

  const branches = [...new Set(students.map(s => s.branch))];
  const years = [...new Set(students.map(s => s.year))];

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = filterBranch === "all" || student.branch === filterBranch;
    const matchesYear = filterYear === "all" || student.year.toString() === filterYear;
    return matchesSearch && matchesBranch && matchesYear;
  });

  const handleApprove = async (studentFirebaseUid) => {
    if (!tpoId) {
      setToast({ message: 'TPO not found', type: 'error' });
      return;
    }
    try {
      console.debug('Approving student', studentFirebaseUid, 'for tpo', tpoId);
      const res = await fetch(`http://localhost:8000/api/tpos/${tpoId}/approve-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentUid: studentFirebaseUid })
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ message: data.error || 'Failed to approve student', type: 'error' });
        return;
      }
      // update local state
      setStudents(prev => prev.map(s => s.firebaseUid === studentFirebaseUid ? { ...s, status: 'verified', verified: true, pendingVerification: false, rejected: false } : s));
      setSelectedStudent(null);
      setToast({ message: 'Student approved successfully!', type: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ message: 'Network error during approval', type: 'error' });
    }
  };

  const handleReject = (studentFirebaseUid) => {
    if (!tpoId) {
      setToast({ message: 'TPO not found', type: 'error' });
      return;
    }
    (async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/tpos/${tpoId}/reject-verification`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentUid: studentFirebaseUid, reason: 'Rejected by TPO' })
        });
        const data = await res.json();
        if (!res.ok) {
          setToast({ message: data.error || 'Failed to reject student', type: 'error' });
          return;
        }
        setStudents(prev => prev.map(s => s.firebaseUid === studentFirebaseUid ? { ...s, status: 'rejected', pendingVerification: false, rejected: true } : s));
        setSelectedStudent(null);
        setToast({ message: 'Student rejected', type: 'error' });
      } catch (err) {
        console.error(err);
        setToast({ message: 'Network error during rejection', type: 'error' });
      }
    })();
  };

  const stats = {
    pending: students.filter(s => s.pendingVerification).length,
    verified: students.filter(s => s.verified).length,
    rejected: students.filter(s => s.rejected).length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 p-3 rounded-lg">
          <GraduationCap size={32} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Student Verification</h2>
          <p className="text-gray-600">Review and verify student profiles for placement eligibility</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-700 font-medium">Pending Review</p>
              <p className="text-3xl font-bold text-yellow-900 mt-1">{stats.pending}</p>
            </div>
            <div className="bg-yellow-200 p-3 rounded-lg">
              <FileSearch size={24} className="text-yellow-700" />
            </div>
          </div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700 font-medium">Verified</p>
              <p className="text-3xl font-bold text-green-900 mt-1">{stats.verified}</p>
            </div>
            <div className="bg-green-200 p-3 rounded-lg">
              <CheckCircle size={24} className="text-green-700" />
            </div>
          </div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-700 font-medium">Rejected</p>
              <p className="text-3xl font-bold text-red-900 mt-1">{stats.rejected}</p>
            </div>
            <div className="bg-red-200 p-3 rounded-lg">
              <XCircle size={24} className="text-red-700" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by name or email..."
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
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Years</option>
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{student.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{student.branch}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{student.year}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-700">{student.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {student.verified ? (
                      <Badge variant="verified">Verified</Badge>
                    ) : student.pendingVerification ? (
                      <Badge variant="pending">Pending</Badge>
                    ) : student.rejected ? (
                      <Badge variant="rejected">Rejected</Badge>
                    ) : (
                      <Badge variant="default">Not requested</Badge>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => setSelectedStudent(student)}
                      className="text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium transition-colors"
                    >
                      <Eye size={18} />
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredStudents.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No students found matching your criteria
          </div>
        )}
      </div>

      {/* Modal */}
      {selectedStudent && (
        <StudentDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}

      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

// Job Verification Component
const JobVerification = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [univJobs, setUnivJobs] = useState([]);
  const [univRecruiters, setUnivRecruiters] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!user || !user.uid) return;
        const res = await fetch(`http://localhost:8000/api/jobs/pending/${user.uid}`);
        if (!res.ok) {
          console.error('Failed to load pending jobs', res.status);
          return;
        }
        const data = await res.json();
        if (!mounted) return;
        setJobs(data.jobs || []);
      } catch (err) {
        console.error('load pending jobs error', err);
      }
    })();
    // also fetch approved jobs visible to this university
    (async () => {
      try {
        if (!user || !user.uid) return;
        const res2 = await fetch(`http://localhost:8000/api/jobs/university/${user.uid}`);
        if (!res2.ok) {
          console.warn('Failed to load university jobs', res2.status);
        } else {
          const data2 = await res2.json();
          if (mounted) setUnivJobs(data2.jobs || []);
        }
      } catch (err) {
        console.error('load university jobs error', err);
      }
    })();
    // fetch recruiters for this university
    (async () => {
      try {
        if (!user || !user.uid) return;
        const r = await fetch(`http://localhost:8000/api/recruiters/university/${user.uid}`);
        if (!r.ok) {
          console.warn('Failed to load university recruiters', r.status);
        } else {
          const data = await r.json();
          if (mounted) setUnivRecruiters(data.recruiters || []);
        }
      } catch (err) {
        console.error('load university recruiters error', err);
      }
    })();
    return () => { mounted = false };
  }, [user]);

  const filteredJobs = jobs.filter(job => {
    const title = (job.title || '').toString();
    const companyName = (job.company || (job.recruiter && job.recruiter.company) || '').toString();
    const matchesSearch = title.toLowerCase().includes(searchTerm.toLowerCase()) || companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const jobStatus = job.status || (job.pendingApproval ? 'pending' : (job.verified ? 'approved' : (job.rejectionReason ? 'rejected' : 'unknown')));
    const matchesTab = activeTab === "all" || jobStatus === activeTab;
    return matchesSearch && matchesTab;
  });

  const filteredUnivJobs = univJobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (job.recruiter && job.recruiter.company && job.recruiter.company.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  const handleApprove = async (jobId) => {
    try {
      const res = await fetch(`http://localhost:8000/api/jobs/${jobId}/approve`, { method: 'POST' });
      if (!res.ok) throw new Error('approve failed');
      const data = await res.json();
      setJobs(prev => prev.map(j => ((j.id === jobId || j._id === jobId) ? data.job : j)));
      setSelectedJob(null);
      setToast({ message: 'Job approved', type: 'success' });
    } catch (err) {
      console.error(err);
      setToast({ message: 'Failed to approve job', type: 'error' });
    }
  };

  const handleReject = async (jobId) => {
    try {
      const res = await fetch(`http://localhost:8000/api/jobs/${jobId}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'Not suitable' }) });
      if (!res.ok) throw new Error('reject failed');
      const data = await res.json();
      setJobs(prev => prev.map(j => ((j.id === jobId || j._id === jobId) ? data.job : j)));
      setSelectedJob(null);
      setToast({ message: 'Job rejected', type: 'error' });
    } catch (err) {
      console.error(err);
      setToast({ message: 'Failed to reject job', type: 'error' });
    }
  };

  const stats = {
    pending: jobs.filter(j => j.status === "pending").length,
    approved: jobs.filter(j => j.status === "approved").length,
    rejected: jobs.filter(j => j.status === "rejected").length,
    companies: univRecruiters.length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="bg-purple-100 p-3 rounded-lg">
          <Briefcase size={32} className="text-purple-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Job Verification</h2>
          <p className="text-gray-600">Review and approve job postings from recruiters</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-700 font-medium">Pending Review</p>
              <p className="text-3xl font-bold text-yellow-900 mt-1">{stats.pending}</p>
            </div>
            <div className="bg-yellow-200 p-3 rounded-lg">
              <FileSearch size={24} className="text-yellow-700" />
            </div>
          </div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700 font-medium">Approved</p>
              <p className="text-3xl font-bold text-green-900 mt-1">{stats.approved}</p>
            </div>
            <div className="bg-green-200 p-3 rounded-lg">
              <CheckCircle size={24} className="text-green-700" />
            </div>
          </div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-700 font-medium">Rejected</p>
              <p className="text-3xl font-bold text-red-900 mt-1">{stats.rejected}</p>
            </div>
            <div className="bg-red-200 p-3 rounded-lg">
              <XCircle size={24} className="text-red-700" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border shadow-sm">
        <div className="border-b">
          <div className="flex gap-2 p-2">
            {["pending", "approved", "rejected", "companies"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab === 'companies' ? 'Companies' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="p-4 border-b">
          <div className="relative">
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

        {/* Job Cards */}
        <div className="p-4 space-y-4">
          {activeTab !== 'university' && activeTab !== 'companies' && filteredJobs.map((job) => {
            const status = job.status || (job.pendingApproval ? 'pending' : (job.verified ? 'approved' : (job.rejectionReason ? 'rejected' : 'unknown')));
            const displayStatus = (status && status.charAt ? status.charAt(0).toUpperCase() + status.slice(1) : String(status));
            const companyName = job.company || (job.recruiter && job.recruiter.company) || job.recruiter?.name || '';
            const key = job.id || job._id || companyName + '_' + (job.title || Math.random());
            const mandatory = job.mandatorySkills || job.skillsRequired || [];

            return (
              <div key={key} className="border rounded-lg p-5 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{job.title}</h3>
                    <p className="text-gray-600 flex items-center gap-2">
                      <Briefcase size={16} />
                      {companyName}
                    </p>
                  </div>
                  <Badge variant={status}>
                    {displayStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={16} className="text-gray-400" />
                    {job.location || '-'}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <DollarSign size={16} className="text-gray-400" />
                    {job.salary || job.salaryRange || '-'}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar size={16} className="text-gray-400" />
                    {job.postedOn ? new Date(job.postedOn).toLocaleDateString() : (job.createdAt ? new Date(job.createdAt).toLocaleDateString() : '-')}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Award size={16} className="text-gray-400" />
                    {job.openings || '-'} openings
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <p className="text-sm text-gray-500 font-medium">Key Skills:</p>
                  <div className="flex flex-wrap gap-1">
                    {mandatory.slice(0, 3).map((skill, idx) => (
                      <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                        {skill}
                      </span>
                    ))}
                    {mandatory.length > 3 && (
                      <span className="text-xs text-gray-500">+{mandatory.length - 3} more</span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setSelectedJob(job)}
                  className="w-full bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Eye size={18} />
                  View Full Details
                </button>
              </div>
            );
          })}

          {/* Companies view: list recruiters who posted jobs for this university */}
          {activeTab === 'companies' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {univRecruiters.map((rec) => (
                <div key={rec._id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-lg">{rec.company || rec.name || 'Company'}</h4>
                      <div className="text-sm text-gray-600">{rec.email}</div>
                    </div>
                    <div className="text-sm text-gray-500">{rec.jobs?.length || 0} jobs</div>
                  </div>

                  <div className="mt-3 space-y-2">
                    {(rec.jobs || []).slice(0,5).map(j => (
                      <div key={j._id} className="flex items-center justify-between gap-3">
                        <div>
                          <div className="font-medium">{j.title}</div>
                          <div className="text-xs text-gray-500">{j.verified ? 'Approved' : (j.pendingApproval ? 'Pending' : 'Not approved')}</div>
                        </div>
                        {j.jobDescriptionFile && (
                          <a href={j.jobDescriptionFile} target="_blank" rel="noreferrer" className="text-xs text-blue-600">PDF</a>
                        )}
                      </div>
                    ))}
                    {rec.jobs && rec.jobs.length > 5 && <div className="text-xs text-gray-500">+{rec.jobs.length - 5} more</div>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* University-visible approved jobs (read-only list) */}
          {activeTab === 'university' && filteredUnivJobs.map((job) => (
            <div key={job._id} className="border rounded-lg p-5 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 mb-1">{job.title}</h3>
                  <p className="text-gray-600 flex items-center gap-2">
                    <Briefcase size={16} />
                    {job.recruiter?.company || job.recruiter?.name || 'Company'}
                  </p>
                </div>
                <Badge variant={job.verified ? 'approved' : 'pending'}>
                  {job.verified ? 'Approved' : 'Pending'}
                </Badge>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin size={16} className="text-gray-400" />
                  {job.location || '-'}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <DollarSign size={16} className="text-gray-400" />
                  {job.salaryRange || job.salary || '-'}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={16} className="text-gray-400" />
                  {new Date(job.createdAt || job.postedOn).toLocaleDateString()}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Award size={16} className="text-gray-400" />
                  {job.openings || '-'} openings
                </div>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <p className="text-sm text-gray-500 font-medium">Key Skills:</p>
                <div className="flex flex-wrap gap-1">
                  {(job.skillsRequired || job.mandatorySkills || []).slice(0,3).map((skill, idx) => (
                    <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <a href={job.jobDescriptionFile} target="_blank" rel="noreferrer" className="w-full inline-block bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2.5 rounded-lg font-medium text-center">
                View Job Description
              </a>
            </div>
          ))}

          {filteredJobs.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No job postings found matching your criteria
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          jobs={jobs}
          setJobs={setJobs}
          onClose={() => setSelectedJob(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}

      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

// Analytics Dashboard Component
const AnalyticsDashboard = () => {
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Total Students Verified</p>
          <h3 className="text-3xl font-bold text-gray-800">198</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Total Jobs Approved</p>
          <h3 className="text-3xl font-bold text-gray-800">24</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Active Recruitment Drives</p>
          <h3 className="text-3xl font-bold text-gray-800">8</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Placement Rate</p>
          <h3 className="text-3xl font-bold text-green-600">78%</h3>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Placement Trend Over Time</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={PLACEMENT_TREND}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <RechartsTooltip />
            <Legend />
            <Line type="monotone" dataKey="placements" stroke="#3b82f6" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Branch-wise Placement Distribution</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={BRANCH_DISTRIBUTION}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="branch" />
            <YAxis />
            <RechartsTooltip />
            <Legend />
            <Bar dataKey="placed" fill="#10b981" name="Placed" />
            <Bar dataKey="total" fill="#e5e7eb" name="Total Students" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// Student Placement Progress Component
const StudentProgress = () => {
  // const [students] = useState(DUMMY_STUDENTS); // Remove this line, use fetched students instead
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const filteredStudents = students.filter(student => {
    if (filterBranch !== 'all' && student.branch !== filterBranch) return false;
    if (filterYear !== 'all' && student.year !== parseInt(filterYear)) return false;
    if (filterStatus !== 'all' && student.placementStatus !== filterStatus) return false;
    return true;
  });

  const branches = ['all', ...new Set(students.map(s => s.branch))];
  const years = ['all', ...new Set(students.map(s => s.year))];
  const statuses = ['all', 'Placed', 'In Process', 'Not Placed'];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-semibold">Student Placement Progress</h2>
          
          <div className="flex flex-wrap gap-3">
            <select 
              value={filterBranch} 
              onChange={(e) => setFilterBranch(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {branches.map(branch => (
                <option key={branch} value={branch}>
                  {branch === 'all' ? 'All Branches' : branch}
                </option>
              ))}
            </select>

            <select 
              value={filterYear} 
              onChange={(e) => setFilterYear(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {years.map(year => (
                <option key={year} value={year}>
                  {year === 'all' ? 'All Years' : year}
                </option>
              ))}
            </select>

            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {statuses.map(status => (
                <option key={status} value={status}>
                  {status === 'all' ? 'All Statuses' : status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Student Name</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Branch</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Year</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">CGPA</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Applied</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Shortlisted</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Company</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-800">{student.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{student.branch}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{student.year}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{student.cgpa}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{student.applied}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{student.shortlisted}</td>
                  <td className="px-4 py-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      student.placementStatus === 'Placed' ? 'bg-green-100 text-green-700' :
                      student.placementStatus === 'In Process' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {student.placementStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {student.company || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No students found matching the selected filters.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Total Students</p>
              <h3 className="text-2xl font-bold text-gray-800">{filteredStudents.length}</h3>
            </div>
            <Users size={32} className="text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">Placed Students</p>
              <h3 className="text-2xl font-bold text-green-600">
                {filteredStudents.filter(s => s.placementStatus === 'Placed').length}
              </h3>
            </div>
            <CheckCircle size={32} className="text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm mb-1">In Process</p>
              <h3 className="text-2xl font-bold text-yellow-600">
                {filteredStudents.filter(s => s.placementStatus === 'In Process').length}
              </h3>
            </div>
            <Clock size={32} className="text-yellow-600" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
const University = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [currentRoute, setCurrentRoute] = useState('/dashboard');
  const { user, role, signOut } = useAuth();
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
      case '/verify/students':
        return <StudentVerification />;
      case '/verify/jobs':
        return <JobVerification />;
      case '/analytics':
        return <AnalyticsDashboard />;
      case '/students':
        return <StudentProgress />;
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

export default University;