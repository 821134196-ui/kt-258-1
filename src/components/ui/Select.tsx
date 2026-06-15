import React from 'react';
import { cn } from '@/lib/utils';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
  label?: string;
  className?: string;
}

const Select: React.FC<SelectProps> = ({ value, options, onChange, label, className }) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm text-text-secondary mb-1.5">{label}</label>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full bg-bg-sub border border-border-default rounded-md px-3 py-2 text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus transition-colors appearance-none bg-no-repeat bg-right cursor-pointer',
          className
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default Select;
