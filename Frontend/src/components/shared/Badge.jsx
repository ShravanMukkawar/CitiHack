import React from 'react';

const Badge = ({ children, variant = "default", className = "" }) => {
  const variants = {
    default: "bg-gray-100 text-gray-800",
    secondary: "bg-purple-100 text-purple-700",
    pending: "bg-yellow-100 text-yellow-800",
    "under review": "bg-blue-100 text-blue-800",
    "interview scheduled": "bg-green-100 text-green-800",
    approved: "bg-green-100 text-green-800",
    verified: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    active: "bg-green-100 text-green-800",
    closed: "bg-gray-100 text-gray-800",
    open: "bg-blue-100 text-blue-800",
    applied: "bg-blue-100 text-blue-800",
    shortlisted: "bg-purple-100 text-purple-800",
    interviewed: "bg-indigo-100 text-indigo-800",
    accepted: "bg-green-100 text-green-800",
    placed: "bg-emerald-100 text-emerald-800"
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${variants[variant.toLowerCase()] || variants.default} ${className}`}>
      {children}
    </span>
  );
};

export default Badge;
