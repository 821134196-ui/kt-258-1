import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

const Card: React.FC<CardProps> = ({ children, className, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-bg-panel border border-border-default rounded-lg p-4 transition-colors',
        onClick && 'hover:border-border-focus cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
};

export default Card;
