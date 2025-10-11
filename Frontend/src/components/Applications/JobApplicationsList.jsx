import React, { useState, useEffect } from 'react';
import { Users, Eye, Download, Mail, Phone, Star, CheckCircle, XCircle, Clock, Filter, Search, Calendar, GraduationCap, Award } from 'lucide-react';
import Badge from '../shared/Badge';
import Toast from '../shared/Toast';

const JobApplicationsList = ({ jobId, recruiter }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [toast, setToast] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, [jobId]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      
      if (!jobId) {
        setApplications([]);
        setLoading(false);
        return;
      }

      const response = await fetch(`http://localhost:8000/api/applications/job/${jobId}`);
      const data = await response.json();
      
      if (response.ok) {
        setApplications(data);
      } else {
        console.error('Failed to fetch applications:', data.error);
        setApplications([]);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const updateApplicationStatus = async (applicationId, newStatus, remarks = '') => {
    setUpdatingStatus(applicationId);
    try {
      const response = await fetch(`http://localhost:8000/api/applications/${applicationId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus,
          remarks,
          recruiterId: recruiter._id
        })
      });

      const data = await response.json();

      if (response.ok) {
        setApplications(applications.map(app => 
          app._id === applicationId 
            ? { ...app, status: newStatus, remarks }
            : app
        ));
        setToast({ message: `Application ${newStatus} successfully`, type: "success" });
      } else {
        setToast({ message: data.error || "Failed to update application", type: "error" });
      }
    } catch (error) {
      console.error('Error updating application:', error);
      setToast({ message: "Error updating application status", type: "error" });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const downloadResume = (resumeUrl) => {
    if (resumeUrl) {
      window.open(resumeUrl, '_blank');
    } else {
      setToast({ message: "Resume not available", type: "error" });
    }
  };

  const filteredApplications = applications.filter(application => {
    const matchesStatus = filterStatus === 'all' || application.status === filterStatus;
    const matchesSearch = searchTerm === '' || 
      application.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      application.student?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      application.student?.university?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesStatus && matchesSearch;
  });

  const getStatusColor = (status) => {
    const colors = {
      applied: 'blue',
      reviewed: 'yellow',
      shortlisted: 'purple',
      interviewed: 'indigo',
      accepted: 'green',
      rejected: 'red',
      placed: 'emerald'
    };
    return colors[status] || 'gray';
  };

  const ApplicationCard = ({ application }) => {
    const { student, status, appliedAt, remarks } = application;
    
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-semibold text-gray-900">{student?.name || 'Unknown Student'}</h3>
              <Badge variant={status}>{status}</Badge>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
              <div className="flex items-center gap-1">
                <Mail size={14} />
                <span>{student?.email}</span>
              </div>
              {student?.phone && (
                <div className="flex items-center gap-1">
                  <Phone size={14} />
                  <span>{student?.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <GraduationCap size={14} />
                <span>{student?.university}</span>
              </div>
              <div className="flex items-center gap-1">
                <Award size={14} />
                <span>{student?.branch} - {student?.year}</span>
              </div>
            </div>

            {student?.cgpa && (
              <div className="text-sm text-gray-600 mb-2">
                <strong>CGPA:</strong> {student.cgpa}
              </div>
            )}

            <div className="text-xs text-gray-500">
              Applied: {new Date(appliedAt).toLocaleString()}
            </div>
          </div>

          <div className="flex flex-col gap-2 ml-4">
            <button
              onClick={() => setSelectedApplication(application)}
              className="flex items-center gap-2 px-3 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-sm"
            >
              <Eye size={14} />
              View Profile
            </button>
            
            {student?.resumeFile && (
              <button
                onClick={() => downloadResume(student.resumeFile)}
                className="flex items-center gap-2 px-3 py-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors text-sm"
              >
                <Download size={14} />
                Resume
              </button>
            )}
          </div>
        </div>

        {student?.resumeSkills && student.resumeSkills.length > 0 && (
          <div className="mb-4">
            <span className="text-sm font-medium text-gray-700">Skills:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {student.resumeSkills.slice(0, 5).map((skill, index) => (
                <Badge key={index} variant="default" className="text-xs">
                  {skill}
                </Badge>
              ))}
              {student.resumeSkills.length > 5 && (
                <Badge variant="default" className="text-xs">
                  +{student.resumeSkills.length - 5} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {remarks && (
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-700">Remarks:</span>
            <p className="text-sm text-gray-600 mt-1">{remarks}</p>
          </div>
        )}

        <div className="flex gap-2 pt-4 border-t border-gray-100">
          {status === 'applied' && (
            <>
              <button
                onClick={() => updateApplicationStatus(application._id, 'reviewed')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm disabled:bg-blue-400"
              >
                <Eye size={14} />
                Mark as Reviewed
              </button>
              <button
                onClick={() => updateApplicationStatus(application._id, 'rejected')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm disabled:bg-red-400"
              >
                <XCircle size={14} />
                Reject
              </button>
            </>
          )}

          {status === 'reviewed' && (
            <>
              <button
                onClick={() => updateApplicationStatus(application._id, 'shortlisted')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm disabled:bg-purple-400"
              >
                <Star size={14} />
                Shortlist
              </button>
              <button
                onClick={() => updateApplicationStatus(application._id, 'rejected')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm disabled:bg-red-400"
              >
                <XCircle size={14} />
                Reject
              </button>
            </>
          )}

          {status === 'shortlisted' && (
            <>
              <button
                onClick={() => updateApplicationStatus(application._id, 'interviewed')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm disabled:bg-indigo-400"
              >
                <Calendar size={14} />
                Mark Interviewed
              </button>
              <button
                onClick={() => updateApplicationStatus(application._id, 'rejected')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm disabled:bg-red-400"
              >
                <XCircle size={14} />
                Reject
              </button>
            </>
          )}

          {status === 'interviewed' && (
            <>
              <button
                onClick={() => updateApplicationStatus(application._id, 'accepted')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm disabled:bg-green-400"
              >
                <CheckCircle size={14} />
                Accept
              </button>
              <button
                onClick={() => updateApplicationStatus(application._id, 'rejected')}
                disabled={updatingStatus === application._id}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm disabled:bg-red-400"
              >
                <XCircle size={14} />
                Reject
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  const StudentProfileModal = ({ application, onClose }) => {
    const { student } = application;
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{student?.name}</h2>
                <p className="text-gray-600">{student?.email}</p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Academic Details</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>University:</strong> {student?.university}</p>
                  <p><strong>Branch:</strong> {student?.branch}</p>
                  <p><strong>Graduation Year:</strong> {student?.year}</p>
                  <p><strong>CGPA:</strong> {student?.cgpa}</p>
                </div>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Contact Information</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Email:</strong> {student?.email}</p>
                  {student?.phone && <p><strong>Phone:</strong> {student.phone}</p>}
                  {student?.linkedInId && (
                    <p><strong>LinkedIn:</strong> 
                      <a href={student.linkedInId} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline ml-1">
                        Profile
                      </a>
                    </p>
                  )}
                  {student?.githubId && (
                    <p><strong>GitHub:</strong> 
                      <a href={student.githubId} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline ml-1">
                        Profile
                      </a>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {student?.resumeSkills && student.resumeSkills.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {student.resumeSkills.map((skill, index) => (
                    <Badge key={index} variant="default">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {student?.resumeInterests && student.resumeInterests.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Interests</h3>
                <div className="flex flex-wrap gap-2">
                  {student.resumeInterests.map((interest, index) => (
                    <Badge key={index} variant="default">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">Application Status</h3>
              <div className="flex items-center gap-4">
                <Badge variant={application.status}>{application.status}</Badge>
                <span className="text-sm text-gray-600">
                  Applied on: {new Date(application.appliedAt).toLocaleDateString()}
                </span>
              </div>
              {application.remarks && (
                <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">{application.remarks}</p>
                </div>
              )}
            </div>

            {student?.resumeFile && (
              <div className="pt-4 border-t border-gray-100">
                <button
                  onClick={() => downloadResume(student.resumeFile)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download size={16} />
                  Download Resume
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Job Applications</h2>
        <Badge variant="default">{applications.length} Total Applications</Badge>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-500" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="all">All Status</option>
            <option value="applied">Applied</option>
            <option value="reviewed">Reviewed</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interviewed">Interviewed</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search size={16} className="text-gray-500" />
          <input
            type="text"
            placeholder="Search by name, email, or university..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {filteredApplications.length === 0 ? (
        <div className="text-center py-8">
          <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {applications.length === 0 ? 'No Applications Yet' : 'No Matching Applications'}
          </h3>
          <p className="text-gray-600">
            {applications.length === 0 
              ? 'No students have applied to this job yet.'
              : 'No applications match your current filters.'
            }
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredApplications.map((application) => (
            <ApplicationCard key={application._id} application={application} />
          ))}
        </div>
      )}

      {selectedApplication && (
        <StudentProfileModal
          application={selectedApplication}
          onClose={() => setSelectedApplication(null)}
        />
      )}

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default JobApplicationsList;
