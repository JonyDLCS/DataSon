import { cn } from '@/lib/cn';

type CardProps = {
  children?: React.ReactNode;
  className?: string;
  variant?: 'solid' | 'glass';
  as?: 'div' | 'section' | 'header';
};

export function Card({ children, className, variant = 'solid', as: Tag = 'div' }: CardProps) {
  return (
    <Tag
      className={cn(
        'rounded-panel border border-border p-4 md:p-5',
        variant === 'solid' && 'bg-panel shadow-card',
        variant === 'glass' && 'bg-panel/85 shadow-float backdrop-blur-xl',
        className
      )}
    >
      {children}
    </Tag>
  );
}