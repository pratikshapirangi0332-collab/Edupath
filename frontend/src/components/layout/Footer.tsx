import { Link } from 'react-router-dom';
import { GitBranch, MessageSquare, Rss, Mail, ExternalLink } from 'lucide-react';
import { VTU_LINKS } from '../../constants';
import { EduPathLogo } from '../brand/EduPathLogo';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-white border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="mb-4">
              <EduPathLogo size="md" showTagline inverted />
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              Your complete beginner-to-professional engineering learning platform.
            </p>
            <div className="flex gap-3">
              {[
                { Icon: GitBranch, href: '/coding', label: 'Coding Arena', internal: true },
                { Icon: MessageSquare, href: '/about#contact', label: 'Contact', internal: true },
                { Icon: Rss, href: '/vtu', label: 'VTU Updates', internal: true },
                { Icon: Mail, href: 'mailto:support@edupath.app', label: 'Email', internal: false },
              ].map(({ Icon, href, label, internal }) =>
                internal ? (
                  <Link
                    key={label}
                    to={href}
                    aria-label={label}
                    className="p-2.5 bg-slate-800 hover:bg-primary-600 rounded-xl transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </Link>
                ) : (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="p-2.5 bg-slate-800 hover:bg-primary-600 rounded-xl transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                )
              )}
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-semibold text-white mb-4">Platform</h4>
            <ul className="space-y-2.5">
              {[
                { label: 'Home', href: '/home' },
                { label: 'My Engineering Journey', href: '/journey' },
                { label: 'Trending Courses', href: '/courses' },
                { label: 'Quizzes', href: '/quizzes' },
                { label: 'Code Arena', href: '/coding' },
                { label: 'My Notes', href: '/notes' },
                { label: 'My Certificates', href: '/certificates' },
              ].map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-sm text-slate-400 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* VTU Resources */}
          <div>
            <h4 className="font-semibold text-white mb-4">VTU Resources</h4>
            <ul className="space-y-2.5">
              {[
                { label: 'VTU Results', href: VTU_LINKS.results, external: true },
                { label: 'NIRF University Ranking', href: 'https://www.nirfindia.org/', external: true },
                { label: 'VTU Study Materials', href: '/vtu', external: false },
              ].map((link) => (
                <li key={link.label}>
                  {link.external ? (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-slate-400 hover:text-white transition-colors flex items-center gap-1"
                    >
                      {link.label}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <Link to={link.href} className="text-sm text-slate-400 hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-2.5">
              {[
                { label: 'About EduPath', href: '/about' },
                { label: 'Contact Us', href: '/contact' },
                { label: 'Privacy Policy', href: '/privacy' },
                { label: 'Terms of Service', href: '/terms' },
                { label: 'Help Center', href: '/help' },
              ].map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-sm text-slate-400 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <p className="text-sm text-slate-400">© 2026 EduPath. All rights reserved.</p>
            <p className="text-xs text-slate-500 mt-1">Made With Love By CSE Department.</p>
          </div>
          <p className="text-sm text-slate-500 shrink-0">
            Learn. Practice. Grow. Achieve.
          </p>
        </div>
      </div>
    </footer>
  );
}
