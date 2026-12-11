import React from 'react';
import { User } from '../types';

export type ActiveTab = 'events' | 'bookings' | 'admin' | 'auth';

interface NavbarProps {
  user: User | null;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeTab,
  onSelectTab,
  onLogout,
}) => {
  const navBtnClass = (tab: ActiveTab) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      activeTab === tab
        ? 'bg-indigo-600 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex items-center gap-2 text-left"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-lg">
            E
          </span>
          <div>
            <span className="font-bold text-slate-900 text-lg tracking-tight">
              EventHub
            </span>
            <span className="hidden sm:block text-xs text-slate-500">
              Event Ticket Booking
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className={navBtnClass('events')}
          >
            Events
          </button>

          {user && (
            <button
              type="button"
              onClick={() => onSelectTab('bookings')}
              className={navBtnClass('bookings')}
            >
              My Bookings
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              className={navBtnClass('admin')}
            >
              Admin
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-3 ml-2 pl-3 border-l border-slate-200">
              <div className="hidden sm:block text-right">
                <div className="text-sm font-medium text-slate-800">
                  {user.name}
                </div>
                <div className="text-xs text-slate-500 capitalize">
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab('auth')}
              className={navBtnClass('auth')}
            >
              Login / Register
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
