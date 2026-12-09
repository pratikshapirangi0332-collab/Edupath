import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, fmt = 'MMM d, yyyy') {
  return format(new Date(date), fmt);
}

export function formatRelativeTime(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '…';
}

export function getBranchLabel(value: string): string {
  const branches: Record<string, string> = {
    CSE: 'Computer Science',
    ISE: 'Information Science',
    AIML: 'AI & Machine Learning',
    'CSE-DS': 'CSE (Data Science)',
    ECE: 'Electronics & Communication',
    EEE: 'Electrical & Electronics',
    ME: 'Mechanical Engineering',
    CE: 'Civil Engineering',
    OTHER: 'Other',
  };
  return branches[value] || value;
}

export function getDifficultyColor(level: string): string {
  const colors: Record<string, string> = {
    beginner: 'badge-success',
    intermediate: 'badge-warning',
    advanced: 'badge-danger',
    easy: 'badge-success',
    medium: 'badge-warning',
    hard: 'badge-danger',
  };
  return colors[level] || 'badge-primary';
}

export function generateInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function getProgressColor(progress: number): string {
  if (progress < 30) return 'from-red-500 to-orange-500';
  if (progress < 70) return 'from-amber-500 to-yellow-400';
  return 'from-emerald-500 to-green-400';
}

export function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  if (count === 1) return `${count} ${singular}`;
  return `${count} ${plural || singular + 's'}`;
}

export function getApiError(error: unknown): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const e = error as { response?: { data?: { message?: string } } };
    return e.response?.data?.message || 'An unexpected error occurred.';
  }
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
}
