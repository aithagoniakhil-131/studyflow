import React from 'react';

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  ...props
}) => {
  const baseStyle = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variants = {
    primary: 'bg-brand-purple hover:bg-brand-purple-hover text-white shadow-[0_4px_18px_rgba(157,123,245,0.24)] active:scale-98',
    rayse: 'bg-white text-zinc-950 hover:bg-zinc-200 shadow-[0_4px_18px_rgba(255,255,255,0.14)] font-semibold active:scale-98',
    secondary: 'border border-white/[0.1] text-text-primary bg-white/[0.04] hover:bg-white/[0.08] active:scale-98',
    glass: 'glass-card hover:bg-white/[0.08] border-white/[0.09] text-text-primary active:scale-98',
    danger: 'bg-priority-high/15 border border-priority-high/35 hover:bg-priority-high/25 text-priority-high active:scale-98',
    ghost: 'text-text-muted hover:text-text-primary hover:bg-white/[0.05] active:scale-98'
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2 gap-2',
    lg: 'text-base px-6 py-3 gap-2.5'
  };

  return (
    <button
      type={type}
      className={`${baseStyle} ${variants[variant] || variants.primary} ${sizes[size]} ${className}`}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
};
