import { AlertTriangle, Award, BarChart3, Bell, Briefcase, Calendar, CheckCircle, ChevronDown, Clock, Code, DollarSign, Download, Eye, FileSearch, FileText, GraduationCap, LayoutDashboard, LogOut, Mail, MapPin, Menu, Search, Target, TrendingUp, User, Users, X, XCircle } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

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

// Rejection Statistics Component
const RejectionStatistics = ({ rejectionStats = {} }) => {
  const {
    totalStudents = 0,
    verifiedStudents = 0,
    rejectedStudents = 0,
    rejectionRate = 0,
    rejectionReasons = {},
    recentRejections = []
  } = rejectionStats;

  const reasonsData = Object.entries(rejectionReasons).map(([reason, count]) => ({
    reason,
    count
  }));

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800">Rejection Statistics</h3>
        <div className="text-sm text-gray-600">
          Total Rejections: <span className="font-medium text-red-600">{rejectedStudents}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-red-600 mb-1">Rejection Rate</p>
              <p className="text-2xl font-bold text-red-800">{rejectionRate}%</p>
            </div>
            <XCircle size={24} className="text-red-600" />
          </div>
        </div>
        
        <div className="bg-amber-50 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-amber-600 mb-1">Pending Review</p>
              <p className="text-2xl font-bold text-amber-800">{totalStudents - verifiedStudents - rejectedStudents}</p>
            </div>
            <Clock size={24} className="text-amber-600" />
          </div>
        </div>
        
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600 mb-1">Verified</p>
              <p className="text-2xl font-bold text-green-800">{verifiedStudents}</p>
            </div>
            <CheckCircle size={24} className="text-green-600" />
          </div>
        </div>
      </div>

      {reasonsData.length > 0 && (
        <div className="mb-6">
          <h4 className="font-medium text-gray-800 mb-3">Common Rejection Reasons</h4>
          <div className="space-y-2">
            {reasonsData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-700">{item.reason}</span>
                <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {recentRejections.length > 0 && (
        <div>
          <h4 className="font-medium text-gray-800 mb-3">Recent Rejections</h4>
          <div className="space-y-2">
            {recentRejections.map((rejection, idx) => (
              <div key={idx} className="p-3 bg-red-50 border border-red-100 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm text-gray-800">{rejection.name}</span>
                  <span className="text-xs text-gray-600">
                    {new Date(rejection.rejectedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-red-700 truncate">{rejection.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Student Profile Disclaimer for Unverified Students
const StudentProfileDisclaimer = ({ student, onClose }) => {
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

// Rejection Modal with Remarks
const RejectionModal = ({ student, onClose, onReject }) => {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    
    setIsSubmitting(true);
    await onReject(student.firebaseUid, reason.trim());
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Reject Student Verification</h3>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <XCircle size={24} />
            </button>
          </div>
          
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">
              You are about to reject the verification for <strong>{student.name}</strong>
            </p>
            <p className="text-sm text-gray-500">
              Please provide a reason that will help the student understand what needs to be corrected.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Rejection *
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent"
                rows="4"
                placeholder="e.g., Profile information incomplete, CGPA verification required, Invalid documents uploaded..."
                required
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                disabled={isSubmitting || !reason.trim()}
              >
                {isSubmitting ? 'Rejecting...' : 'Reject Student'}
              </button>
            </div>
          </form>
        </div>
      </div>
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
const DashboardOverview = ({ placementStats = {}, rejectionStats = {} }) => {
  const stats = placementStats.stats || { totalStudents: 0, placedStudents: 0, inProcessStudents: 0, notPlacedStudents: 0 };
  const students = placementStats.students || [];
  
  // Count verified students
  const verifiedStudents = students.filter(s => s.verified).length;
  
  // Calculate placement rate
  const placementRate = stats.totalStudents > 0 
    ? Math.round((stats.placedStudents / stats.totalStudents) * 100) 
    : 0;

  const dashboardStats = [
    { label: 'Total Students', value: stats.totalStudents.toString(), change: '', icon: Users, color: 'blue' },
    { label: 'Verified Students', value: verifiedStudents.toString(), change: '', icon: CheckCircle, color: 'green' },
    { label: 'Students Placed', value: stats.placedStudents.toString(), change: '', icon: Briefcase, color: 'purple' },
    { label: 'Placement Rate', value: `${placementRate}%`, change: '', icon: TrendingUp, color: 'orange' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {dashboardStats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
                  <h3 className="text-3xl font-bold text-gray-800">{stat.value}</h3>
                  {stat.change && (
                    <p className="text-green-600 text-sm mt-2 flex items-center gap-1">
                      <TrendingUp size={14} />
                      {stat.change}
                    </p>
                  )}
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
              <span className="bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                {students.filter(s => s.pendingVerification).length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <span className="text-sm text-gray-700">Students in process</span>
              <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                {stats.inProcessStudents}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-gray-700">Students not placed</span>
              <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                {stats.notPlacedStudents}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Add Rejection Statistics if data is available */}
      {Object.keys(rejectionStats).length > 0 && (
        <div className="mt-6">
          <RejectionStatistics rejectionStats={rejectionStats} />
        </div>
      )}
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
              <p className="font-semibold text-gray-900">{student.name || 'Not provided'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-semibold text-gray-900 flex items-center gap-2">
                <Mail size={16} className="text-gray-400" />
                {student.email || 'Not provided'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Branch</p>
              <p className="font-semibold text-gray-900">{student.branch || 'Not specified'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Graduation Year</p>
              <p className="font-semibold text-gray-900">{student.year || 'Not specified'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">CGPA</p>
              <p className="font-semibold text-gray-900 flex items-center gap-2">
                <Award size={16} className="text-yellow-500" />
                {student.cgpa || 'Not provided'} / 10
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">University</p>
              <p className="font-semibold text-gray-900">{student.university || 'Not specified'}</p>
            </div>
          </div>

          {/* Skills from Resume */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <Code size={16} />
              Resume Skills
            </p>
            <div className="flex flex-wrap gap-2">
              {student.resumeSkills && student.resumeSkills.length > 0 ? (
                student.resumeSkills.map((skill, idx) => (
                  <Badge key={idx}>{skill}</Badge>
                ))
              ) : (
                <div className="text-sm text-gray-500">No skills from resume</div>
              )}
            </div>
          </div>

          {/* Interests from Resume */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <Target size={16} />
              Resume Interests
            </p>
            <div className="flex flex-wrap gap-2">
              {student.resumeInterests && student.resumeInterests.length > 0 ? (
                student.resumeInterests.map((interest, idx) => (
                  <Badge key={idx} variant="default">{interest}</Badge>
                ))
              ) : (
                <div className="text-sm text-gray-500">No interests from resume</div>
              )}
            </div>
          </div>

          {/* GitHub and LinkedIn */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <User size={16} />
              Social Profiles
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500">GitHub ID</p>
                <p className="font-medium text-gray-800">{student.githubId || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">LinkedIn ID</p>
                <p className="font-medium text-gray-800">{student.linkedInId || 'Not provided'}</p>
              </div>
            </div>
          </div>

          {/* Placement Status */}
          <div>
            <p className="text-sm text-gray-500 mb-2 flex items-center gap-2">
              <Briefcase size={16} />
              Placement Status
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500">Status</p>
                <Badge variant={
                  student.placementStatus === 'Placed' ? 'approved' :
                  student.placementStatus === 'In Process' ? 'pending' : 'default'
                }>
                  {student.placementStatus || 'Not Placed'}
                </Badge>
              </div>
              {student.placedCompany && (
                <div>
                  <p className="text-xs text-gray-500">Company</p>
                  <p className="font-medium text-gray-800">{student.placedCompany}</p>
                </div>
              )}
            </div>
          </div>

          {/* Resume */}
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

            {!student.verified && !student.rejected && (
              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => onApprove(student.firebaseUid)}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <CheckCircle size={20} />
                  Approve Student
                </button>
                <button
                  onClick={() => onReject(student)}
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
  const [rejectionStudent, setRejectionStudent] = useState(null);
  const [toast, setToast] = useState(null);

  const branches = [...new Set(students.map(s => s.branch).filter(Boolean))];
  const years = [...new Set(students.map(s => s.year).filter(Boolean))];

  const filteredStudents = students.filter(student => {
    const matchesSearch = (student.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (student.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch = filterBranch === "all" || student.branch === filterBranch;
    const matchesYear = filterYear === "all" || student.year?.toString() === filterYear;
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

  const handleReject = async (studentFirebaseUid, reason) => {
    if (!tpoId) {
      setToast({ message: 'TPO not found', type: 'error' });
      return;
    }
    try {
      const res = await fetch(`http://localhost:8000/api/tpos/${tpoId}/reject-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentUid: studentFirebaseUid, reason: reason || 'Rejected by TPO' })
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ message: data.error || 'Failed to reject student', type: 'error' });
        return;
      }
      setStudents(prev => prev.map(s => s.firebaseUid === studentFirebaseUid ? { 
        ...s, 
        verified: false, 
        pendingVerification: false, 
        rejected: true,
        rejectionReason: reason,
        rejectedAt: new Date().toISOString()
      } : s));
      setSelectedStudent(null);
      setToast({ message: 'Student rejected with reason provided', type: 'error' });
    } catch (err) {
      console.error(err);
      setToast({ message: 'Network error during rejection', type: 'error' });
    }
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
          onReject={(student) => {
            setRejectionStudent(student);
            setSelectedStudent(null);
          }}
        />
      )}

      {/* Rejection Modal */}
      {rejectionStudent && (
        <RejectionModal
          student={rejectionStudent}
          onClose={() => setRejectionStudent(null)}
          onReject={handleReject}
        />
      )}

      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

// Job Verification Component
// Job Detail Modal Component
const JobDetailModal = ({ job, onClose }) => {
  if (!job) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-gray-800">Job Details</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={24} />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-lg text-gray-900">{job.title}</h4>
              <p className="text-gray-600">{job.recruiter?.companyName}</p>
              <p className="text-sm text-gray-500">Contact: {job.recruiter?.email}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-500">Location:</span>
                <p className="text-gray-800">{job.location || 'Not specified'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Salary Range:</span>
                <p className="text-gray-800">{job.salaryRange || 'Not specified'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Employment Type:</span>
                <p className="text-gray-800">{job.employmentType || 'Not specified'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Posted Date:</span>
                <p className="text-gray-800">{new Date(job.createdAt).toLocaleDateString()}</p>
              </div>
            </div>

            {job.description && (
              <div>
                <span className="text-sm font-medium text-gray-500">Job Description:</span>
                <p className="text-gray-800 mt-1 whitespace-pre-wrap">{job.description}</p>
              </div>
            )}

            {job.skillsRequired && job.skillsRequired.length > 0 && (
              <div>
                <span className="text-sm font-medium text-gray-500">Required Skills:</span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {job.skillsRequired.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {job.interestsRequired && job.interestsRequired.length > 0 && (
              <div>
                <span className="text-sm font-medium text-gray-500">Relevant Interests:</span>
                <div className="flex flex-wrap gap-2 mt-2">
                  {job.interestsRequired.map((interest, idx) => (
                    <span key={idx} className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {job.branch && (
              <div>
                <span className="text-sm font-medium text-gray-500">Target Branch:</span>
                <p className="text-gray-800">{job.branch}</p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t">
            <button
              onClick={onClose}
              className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Job Rejection Modal Component
const JobRejectionModal = ({ job, onClose, onReject }) => {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (reason.trim().length < 10) {
      alert('Rejection reason must be at least 10 characters long');
      return;
    }
    
    setIsSubmitting(true);
    try {
      await onReject(job._id, reason.trim());
      onClose();
    } catch (error) {
      console.error('Rejection error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-lg w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-red-800 flex items-center gap-2">
              <XCircle className="text-red-500" size={24} />
              Reject Job Posting
            </h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={24} />
            </button>
          </div>

          <div className="mb-4">
            <h4 className="font-medium text-gray-800 mb-2">{job.title}</h4>
            <p className="text-sm text-gray-600">Company: {job.recruiter?.companyName}</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="rejectionReason" className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Rejection <span className="text-red-500">*</span>
              </label>
              <textarea
                id="rejectionReason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows="4"
                placeholder="Please provide a detailed reason for rejecting this job posting (minimum 10 characters)..."
                required
                minLength="10"
                maxLength="500"
              />
              <div className="text-xs text-gray-500 mt-1">
                {reason.length}/500 characters (minimum 10 required)
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                disabled={isSubmitting || reason.trim().length < 10}
              >
                {isSubmitting ? 'Rejecting...' : 'Reject Job'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

const JobVerification = () => {
  const { user } = useAuth();
  const [allJobs, setAllJobs] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [activeTab, setActiveTab] = useState("pending");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchJobs = async () => {
    if (!user || !user.uid) return;
    
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`http://localhost:8000/api/tpos/${user.uid}/jobs`, {
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setAllJobs(data.jobs || []);
        setStats(data.stats || { total: 0, pending: 0, approved: 0, rejected: 0 });
      } else {
        console.error('Failed to load jobs:', response.status);
        setToast({ message: 'Failed to load jobs', type: 'error' });
      }
    } catch (err) {
      console.error('Load jobs error:', err);
      setToast({ message: 'Error loading jobs', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [user]);

  const getJobStatus = (job) => {
    if (job.pendingApproval) return 'pending';
    if (job.verified && !job.rejectionReason) return 'approved';
    if (job.rejectionReason) return 'rejected';
    return 'unknown';
  };

  const filteredJobs = allJobs.filter(job => {
    const title = (job.title || '').toLowerCase();
    const companyName = (job.recruiter?.companyName || '').toLowerCase();
    const matchesSearch = title.includes(searchTerm.toLowerCase()) || 
                         companyName.includes(searchTerm.toLowerCase());
    
    const jobStatus = getJobStatus(job);
    const matchesTab = activeTab === "all" || jobStatus === activeTab;
    
    return matchesSearch && matchesTab;
  });

  const handleApprove = async (jobId) => {
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`http://localhost:8000/api/tpos/${user.uid}/jobs/${jobId}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        setToast({ message: 'Job approved successfully!', type: 'success' });
        fetchJobs(); // Refresh the jobs list
      } else {
        const error = await response.json();
        setToast({ message: error.error || 'Failed to approve job', type: 'error' });
      }
    } catch (err) {
      console.error('Approve error:', err);
      setToast({ message: 'Failed to approve job', type: 'error' });
    }
  };

  const handleReject = async (jobId, reason) => {
    try {
      const idToken = await user.getIdToken();
      const response = await fetch(`http://localhost:8000/api/tpos/${user.uid}/jobs/${jobId}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason }),
      });
      
      if (response.ok) {
        setToast({ message: 'Job rejected successfully!', type: 'success' });
        fetchJobs(); // Refresh the jobs list
      } else {
        const error = await response.json();
        setToast({ message: error.error || 'Failed to reject job', type: 'error' });
      }
    } catch (err) {
      console.error('Reject error:', err);
      setToast({ message: 'Failed to reject job', type: 'error' });
    }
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
            {["pending", "approved", "rejected", "all"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)} 
                <span className="ml-2 text-xs opacity-75">
                  ({tab === 'all' ? allJobs.length : 
                    tab === 'pending' ? stats.pending :
                    tab === 'approved' ? stats.approved :
                    stats.rejected})
                </span>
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
        <div className="p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-12">
              <Briefcase size={48} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs found</h3>
              <p className="text-gray-500">
                {activeTab === 'pending' ? 'No jobs are currently pending verification.' :
                 activeTab === 'approved' ? 'No jobs have been approved yet.' :
                 activeTab === 'rejected' ? 'No jobs have been rejected yet.' :
                 'No jobs match your search criteria.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((job) => {
                const status = getJobStatus(job);
                const displayStatus = status.charAt(0).toUpperCase() + status.slice(1);
                const companyName = job.recruiter?.companyName || 'Unknown Company';

                return (
                  <div key={job._id} className="border rounded-lg p-5 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{job.title}</h3>
                        <p className="text-gray-600 flex items-center gap-2">
                          <Briefcase size={16} />
                          {companyName}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Contact: {job.recruiter?.email}
                        </p>
                      </div>
                      <Badge variant={status}>
                        {displayStatus}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin size={16} className="text-gray-400" />
                        {job.location || 'Not specified'}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <DollarSign size={16} className="text-gray-400" />
                        {job.salaryRange || 'Not specified'}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar size={16} className="text-gray-400" />
                        Posted: {new Date(job.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    {job.skillsRequired && job.skillsRequired.length > 0 && (
                      <div className="flex items-center gap-2 mb-4">
                        <p className="text-sm text-gray-500 font-medium">Required Skills:</p>
                        <div className="flex flex-wrap gap-1">
                          {job.skillsRequired.slice(0, 5).map((skill, idx) => (
                            <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                              {skill}
                            </span>
                          ))}
                          {job.skillsRequired.length > 5 && (
                            <span className="text-xs text-gray-500">+{job.skillsRequired.length - 5} more</span>
                          )}
                        </div>
                      </div>
                    )}

                    {job.description && (
                      <div className="mb-4">
                        <p className="text-sm text-gray-700 line-clamp-2">
                          {job.description}
                        </p>
                      </div>
                    )}

                    {/* Rejection reason display */}
                    {job.rejectionReason && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-800 font-medium mb-1">Rejection Reason:</p>
                        <p className="text-sm text-red-700">{job.rejectionReason}</p>
                        {job.rejectedAt && (
                          <p className="text-xs text-red-600 mt-1">
                            Rejected on: {new Date(job.rejectedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                      >
                        <Eye size={16} />
                        View Details
                      </button>
                      
                      {status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(job._id)}
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors"
                          >
                            <CheckCircle size={16} />
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              setSelectedJob(job);
                              setShowRejectionModal(true);
                            }}
                            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors"
                          >
                            <XCircle size={16} />
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Job Detail Modal */}
      {selectedJob && !showRejectionModal && (
        <JobDetailModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
        />
      )}

      {/* Job Rejection Modal */}
      {showRejectionModal && selectedJob && (
        <JobRejectionModal
          job={selectedJob}
          onClose={() => {
            setShowRejectionModal(false);
            setSelectedJob(null);
          }}
          onReject={handleReject}
        />
      )}

      {/* Toast Notifications */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

// Analytics Dashboard Component
const AnalyticsDashboard = ({ placementStats = {} }) => {
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  
  const stats = placementStats.stats || { totalStudents: 0, placedStudents: 0, inProcessStudents: 0, notPlacedStudents: 0 };
  const branchStats = placementStats.branchStats || {};
  const monthlyTrends = placementStats.monthlyTrends || [];

  // Calculate placement rate
  const placementRate = stats.totalStudents > 0 
    ? Math.round((stats.placedStudents / stats.totalStudents) * 100) 
    : 0;

  // Transform branch stats for chart
  const branchChartData = Object.entries(branchStats).map(([branch, data]) => ({
    branch,
    placed: data.placed || 0,
    total: data.total || 0
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Total Students</p>
          <h3 className="text-3xl font-bold text-gray-800">{stats.totalStudents}</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Students Placed</p>
          <h3 className="text-3xl font-bold text-green-600">{stats.placedStudents}</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">In Process</p>
          <h3 className="text-3xl font-bold text-yellow-600">{stats.inProcessStudents}</h3>
        </div>
        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-gray-600 text-sm mb-1">Placement Rate</p>
          <h3 className="text-3xl font-bold text-green-600">{placementRate}%</h3>
        </div>
      </div>

      {monthlyTrends.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Placement Trend Over Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <RechartsTooltip />
              <Legend />
              <Line type="monotone" dataKey="placements" stroke="#3b82f6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {branchChartData.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-lg font-semibold mb-4">Branch-wise Placement Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={branchChartData}>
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
      )}

      {branchChartData.length === 0 && monthlyTrends.length === 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <BarChart3 className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No Analytics Data Available</h3>
          <p className="text-gray-500">Add some student data to see placement analytics and trends.</p>
        </div>
      )}
    </div>
  );
};

// Student Placement Progress Component
const StudentProgress = ({ studentsData = [], placementStats = {} }) => {
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const students = studentsData || [];
  
  const filteredStudents = students.filter(student => {
    if (filterBranch !== 'all' && student.branch !== filterBranch) return false;
    if (filterYear !== 'all' && student.year !== parseInt(filterYear)) return false;
    if (filterStatus !== 'all' && student.placementStatus !== filterStatus) return false;
    return true;
  });

  // Safely extract unique values with fallbacks
  const branches = ['all', ...new Set(students.map(s => s.branch || 'Unknown').filter(Boolean))];
  const years = ['all', ...new Set(students.map(s => s.year).filter(year => year !== undefined && year !== null))];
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
              {filteredStudents.map((student, index) => {
                const studentId = student._id || student.id || student.firebaseUid || index;
                return (
                  <tr key={studentId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-800">{student.name || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{student.branch || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{student.year || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{student.cgpa || 'N/A'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{student.applied || 0}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{student.shortlisted || 0}</td>
                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        student.placementStatus === 'Placed' ? 'bg-green-100 text-green-700' :
                        student.placementStatus === 'In Process' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {student.placementStatus || 'Not Placed'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {student.placedCompany || student.company || '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            {students.length === 0 ? (
              <div>
                <Users className="mx-auto mb-4 text-gray-400" size={48} />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Student Data Available</h3>
                <p className="text-gray-500">Students will appear here once they register and are verified by the TPO.</p>
              </div>
            ) : (
              <div>
                <Search className="mx-auto mb-4 text-gray-400" size={48} />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Students Found</h3>
                <p className="text-gray-500">No students found matching the selected filters. Try adjusting your search criteria.</p>
              </div>
            )}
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
  
  // Global state for placement data
  const [placementStats, setPlacementStats] = useState({
    stats: { totalStudents: 0, placedStudents: 0, inProcessStudents: 0, notPlacedStudents: 0 },
    branchStats: {},
    monthlyTrends: [],
    students: []
  });
  const [studentsData, setStudentsData] = useState([]);
  const [rejectionStats, setRejectionStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch placement data when user is available
  useEffect(() => {
    const fetchPlacementData = async () => {
      if (!user || !user.uid) return;
      
      setLoading(true);
      setError(null);
      
      try {
        // Fetch placement statistics
        const statsResponse = await fetch(`http://localhost:8000/api/tpos/${user.uid}/placement-stats`);
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setPlacementStats(statsData);
        } else {
          console.warn('Failed to fetch placement stats');
          // Set empty stats to prevent crashes
          setPlacementStats({
            stats: { totalStudents: 0, placedStudents: 0, inProcessStudents: 0, notPlacedStudents: 0 },
            branchStats: {},
            monthlyTrends: [],
            students: []
          });
        }

        // Fetch detailed student placement data
        const studentsResponse = await fetch(`http://localhost:8000/api/tpos/${user.uid}/student-placement-data`);
        if (studentsResponse.ok) {
          const studentsList = await studentsResponse.json();
          setStudentsData(studentsList);
        } else {
          console.warn('Failed to fetch students data');
          setStudentsData([]);
        }

        // Fetch rejection statistics
        const rejectionResponse = await fetch(`http://localhost:8000/api/tpos/${user.uid}/rejection-stats`);
        if (rejectionResponse.ok) {
          const rejectionData = await rejectionResponse.json();
          setRejectionStats(rejectionData);
        } else {
          console.warn('Failed to fetch rejection stats');
          setRejectionStats({});
        }
      } catch (err) {
        console.error('Error fetching placement data:', err);
        setError('Failed to load placement data. Please check your connection.');
        // Set empty data to prevent crashes
        setPlacementStats({
          stats: { totalStudents: 0, placedStudents: 0, inProcessStudents: 0, notPlacedStudents: 0 },
          branchStats: {},
          monthlyTrends: [],
          students: []
        });
        setStudentsData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPlacementData();
  }, [user]);

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <XCircle className="mx-auto mb-4 text-red-500" size={48} />
          <h3 className="text-lg font-semibold text-red-800 mb-2">Error Loading Data</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
          >
            Retry
          </button>
        </div>
      );
    }

    switch (currentRoute) {
      case '/dashboard':
        return <DashboardOverview placementStats={placementStats} rejectionStats={rejectionStats} />;
      case '/verify/students':
        return <StudentVerification />;
      case '/verify/jobs':
        return <JobVerification />;
      case '/analytics':
        return <AnalyticsDashboard placementStats={placementStats} />;
      case '/students':
        return <StudentProgress studentsData={studentsData} placementStats={placementStats} />;
      default:
        return <DashboardOverview placementStats={placementStats} />;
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