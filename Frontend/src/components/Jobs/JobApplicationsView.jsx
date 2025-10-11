import React, { useState } from 'react';
import { Eye, Briefcase, Users } from 'lucide-react';
import JobApplicationsList from '../../components/Applications/JobApplicationsList';
import Badge from '../../components/shared/Badge';

const JobApplicationsView = ({ recruiter }) => {
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    fetchRecruiterJobs();
  }, [recruiter]);

  const fetchRecruiterJobs = async () => {
    try {
      setLoading(true);
      
      if (!recruiter?._id) {
        setJobs([]);
        setLoading(false);
        return;
      }

      // Fetch jobs created by this recruiter
      const response = await fetch(`http://localhost:8000/api/jobs/recruiter/${recruiter._id}`);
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

  const JobCard = ({ job }) => (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{job.title}</h3>
          <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
            <span>{job.location}</span>
            <span>{job.employmentType}</span>
            <span>{job.salaryRange}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge variant={job.verified ? 'approved' : (job.pendingApproval ? 'pending' : 'rejected')}>
            {job.verified ? 'Approved' : (job.pendingApproval ? 'Pending' : 'Rejected')}
          </Badge>
          <span className="text-sm text-gray-500">
            Applications: {job.applicationCount || 0}
          </span>
        </div>
      </div>
      
      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
        {job.description}
      </p>
      
      <div className="flex gap-2">
        <button
          onClick={() => setSelectedJob(job)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Users size={16} />
          View Applications ({job.applicationCount || 0})
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (selectedJob) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSelectedJob(null)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            ← Back to Jobs
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{selectedJob.title}</h2>
            <p className="text-gray-600">Applications for this position</p>
          </div>
        </div>

        <JobApplicationsList jobId={selectedJob._id} recruiter={recruiter} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="bg-blue-100 p-3 rounded-lg">
          <Briefcase size={32} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Job Applications</h2>
          <p className="text-gray-600">Select a job to view its applications</p>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-8">
          <Briefcase className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Jobs Posted</h3>
          <p className="text-gray-600">
            You haven't posted any jobs yet. Post a job to start receiving applications.
          </p>
        </div>
      ) : (
        <div className="grid gap-6">
          {jobs.map((job) => (
            <JobCard key={job._id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
};

export default JobApplicationsView;
