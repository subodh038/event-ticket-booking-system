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
    `px-4 py-2 rounded-lg text-[14px] font-medium transition-colors ${
      activeTab === tab
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="w-full px-6 sm:px-8 lg:px-12 h-[72px] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="flex items-center gap-3 text-left"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-xl shadow-sm">
            E
          </span>
          <div>
            <span className="font-bold text-slate-900 text-[20px] leading-none tracking-tight block">
              EventHub
            </span>
            <span className="hidden sm:block text-[13px] text-slate-500 mt-0.5">
              Event Ticket Booking
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-2.5 flex-wrap">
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
            <div className="flex items-center gap-3 ml-2 pl-4 border-l border-slate-200">
              <div className="hidden sm:block text-right">
                <div className="text-[14px] font-semibold text-slate-800 leading-tight">
                  {user.name}
                </div>
                <div className="text-[13px] text-slate-500 capitalize">
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="px-4 py-2 rounded-lg text-[14px] font-medium border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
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
