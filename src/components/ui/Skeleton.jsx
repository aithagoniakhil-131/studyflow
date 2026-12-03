import React from 'react';

export const Skeleton = ({ className = '', ...props }) => {
  return (
    <div
      className={`animate-pulse bg-white/[0.06] border border-white/[0.04] rounded-xl ${className}`}
      {...props}
    />
  );
};
