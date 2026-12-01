'use client';

import React, { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

export type ButtonProps = Omit<HTMLMotionProps<'button'>, 'ref' | 'children'> & {
  children?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled = false,
      leftIcon,
      rightIcon,
      className = '',
      type = 'button',
      onClick,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    const variantStyles = {
      primary: 'bg-[var(--color-accent)] text-[var(--color-paper)] hover:opacity-90',
      secondary: 'bg-[var(--color-marigold)] text-[var(--color-ink)] hover:opacity-90',
      outline: 'border-2 border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white',
      ghost: 'bg-transparent text-[var(--color-ink)] hover:bg-gray-100',
      danger: 'bg-red-600 text-white hover:bg-red-700',
    };

    const sizeStyles = {
      sm: 'px-3 py-1 text-xs',
      md: 'px-4 py-2 text-sm',
      lg: 'px-6 py-3 text-base',
    };

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        onClick={onClick}
        whileHover={!isDisabled ? { scale: 1.02, y: -1 } : {}}
        whileTap={!isDisabled ? { scale: 0.98, y: 0 } : {}}
        className={'inline-flex items-center justify-center gap-2 rounded-full font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ' + variantStyles[variant] + ' ' + sizeStyles[size] + ' ' + className}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading && (
          <span className="inline-block border-2 border-current border-t-transparent rounded-full w-4 h-4 animate-spin" aria-hidden="true" />
        )}
        {!isLoading && leftIcon && <span className="inline-flex items-center">{leftIcon}</span>}
        <span className="inline-flex items-center whitespace-nowrap">{children}</span>
        {!isLoading && rightIcon && <span className="inline-flex items-center">{rightIcon}</span>}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
