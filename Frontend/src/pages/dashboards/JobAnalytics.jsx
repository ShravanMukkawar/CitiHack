import React from 'react';
import { useAuth } from '../../context/AuthContext';
import JobPostingAnalytics from '../../components/Jobs/JobPostingAnalytics';

const JobAnalytics = () => {
  const { user } = useAuth();
  
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <JobPostingAnalytics recruiter={user} />
    </div>
  );
};

export default JobAnalytics;