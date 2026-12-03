import React from 'react';

export const Card = ({
  children,
  className = '',
  variant = 'default',
  hover = false,
  onClick,
  ...props
}) => {
  const baseStyle = 'rounded-2xl border transition-all duration-200';
  
  const variants = {
    default: 'rayse-surface text-text-primary',
    glass: 'glass-panel text-text-primary',
    flat: 'bg-white/[0.03] border-white/[0.07] text-text-primary',
    outline: 'border border-white/[0.08] bg-transparent text-text-primary'
  };

  const hoverStyle = hover
    ? 'hover:border-white/[0.16] hover:bg-white/[0.04] hover:shadow-[0_14px_34px_-12px_rgba(0,0,0,0.75)] hover:-translate-y-0.5 cursor-pointer'
    : '';

  return (
    <div
      className={`${baseStyle} ${variants[variant] || variants.default} ${hoverStyle} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => (
  <div className={`p-5 pb-3 border-b border-white/[0.06] flex items-center justify-between ${className}`} {...props}>
    {children}
  </div>
);

export const CardBody = ({ children, className = '', ...props }) => (
  <div className={`p-5 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ children, className = '', ...props }) => (
  <div className={`p-5 pt-3 border-t border-white/[0.06] flex items-center justify-between ${className}`} {...props}>
    {children}
  </div>
);
