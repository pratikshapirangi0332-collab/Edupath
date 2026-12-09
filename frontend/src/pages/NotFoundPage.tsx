import { Link } from 'react-router-dom';
import { Home, ArrowLeft, BookOpen } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="relative mb-8 inline-block">
          <div className="text-[120px] font-black text-transparent bg-clip-text bg-gradient-to-br from-primary-400 to-accent-500 leading-none">
            404
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <BookOpen className="w-16 h-16 text-white opacity-10" />
          </div>
        </div>
        
        <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-3">
          Page not found
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
          Oops! The page you're looking for seems to have gone on a study break. Let's get you back on track.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-primary">
            <Home className="w-4 h-4" /> Go Home
          </Link>
          <button onClick={() => history.back()} className="btn-outline">
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
        
        <div className="mt-8 flex flex-wrap gap-3 justify-center text-sm">
          {[
            { label: 'Browse Courses', href: '/courses' },
            { label: 'Take a Quiz', href: '/quizzes' },
            { label: 'My Dashboard', href: '/dashboard' },
          ].map(({ label, href }) => (
            <Link key={href} to={href} className="text-primary-600 hover:underline font-medium">{label}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}
