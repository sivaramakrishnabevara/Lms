import React from 'react';

export default function StatusAlert({ alert, className = '' }) {
  if (!alert || !alert.message) return null;
  const variant = alert.type === 'success' ? 'status-alert-success' : 'status-alert-danger';
  return <div className={`status-alert ${variant} ${className}`}>{alert.message}</div>;
}
