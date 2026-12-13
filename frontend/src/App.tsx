import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthForm } from './components/AuthForm';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { MyBookings } from './components/MyBookings';
import { ActiveTab, Navbar } from './components/Navbar';
import { BookingItem, EventItem, EventSearchParams, User } from './types';

export function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('tb_token')
  );
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('tb_user');
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      localStorage.removeItem('tb_user');
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showMessage = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  };

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);
    try {
      const data = await api.listEvents();
      setEvents(Array.isArray(data?.events) ? data.events : []);
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Failed to load events'
      );
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    if (!token) {
      setBookings([]);
      return;
    }
    try {
      const data = await api.getMyBookings(token);
      setBookings(data.bookings);
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Failed to load bookings'
      );
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (token) {
      loadBookings();
    }
  }, [token, loadBookings]);

  const handleAuthSuccess = (newToken: string, newUser: User) => {
    localStorage.setItem('tb_token', newToken);
    localStorage.setItem('tb_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setActiveTab('events');
    showMessage('success', `Signed in as ${newUser.name}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('tb_token');
    localStorage.removeItem('tb_user');
    setToken(null);
    setUser(null);
    setBookings([]);
    setActiveTab('events');
    showMessage('success', 'Logged out successfully');
  };

  const handleSearch = async (params: EventSearchParams) => {
    setLoadingEvents(true);
    setFeedback(null);
    try {
      const data = await api.searchEvents(params);
      setEvents(Array.isArray(data?.events) ? data.events : []);
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Search failed'
      );
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleBook = async (eventId: number, tickets: number) => {
    if (!token) {
      setActiveTab('auth');
      return;
    }
    setFeedback(null);
    try {
      await api.bookTickets(eventId, tickets, token);
      showMessage(
        'success',
        `Successfully booked ${tickets} ticket(s)!`
      );
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Booking failed'
      );
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!token) return;
    setFeedback(null);
    try {
      await api.cancelBooking(bookingId, token);
      showMessage('success', 'Booking cancelled and seats restored.');
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Cancellation failed'
      );
    }
  };

  const handleCreateEvent = async (payload: Omit<EventItem, 'id'>) => {
    if (!token) return;
    setFeedback(null);
    try {
      await api.createEvent(payload, token);
      showMessage('success', 'Event created successfully.');
      await loadEvents();
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Failed to create event'
      );
      throw err;
    }
  };

  const handleUpdateEvent = async (
    id: number,
    payload: Partial<Omit<EventItem, 'id'>>
  ) => {
    if (!token) return;
    setFeedback(null);
    try {
      await api.updateEvent(id, payload, token);
      showMessage('success', 'Event updated successfully.');
      await loadEvents();
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Failed to update event'
      );
      throw err;
    }
  };

  const handleDeleteEvent = async (id: number) => {
    if (!token) return;
    setFeedback(null);
    try {
      await api.deleteEvent(id, token);
      showMessage('success', 'Event deleted.');
      await Promise.all([loadEvents(), loadBookings()]);
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Failed to delete event'
      );
    }
  };

  const handleAddSeats = async (id: number, seats: number) => {
    if (!token) return;
    setFeedback(null);
    try {
      await api.addSeats(id, seats, token);
      showMessage('success', `Added ${seats} seats to event.`);
      await loadEvents();
    } catch (err) {
      showMessage(
        'error',
        err instanceof Error ? err.message : 'Failed to add seats'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setFeedback(null);
          setActiveTab(tab);
        }}
        onLogout={handleLogout}
      />

      <main className="flex-1 w-full px-6 sm:px-8 lg:px-12 py-8">
        {feedback && (
          <div
            className={`mb-6 rounded-xl px-5 py-3.5 text-[15px] font-medium border flex items-center justify-between ${feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
              }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[13px] underline ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'auth' && <AuthForm onSuccess={handleAuthSuccess} />}

        {activeTab === 'events' && (
          <div>
            <div className="mb-6">
              <h1 className="text-[30px] leading-tight font-bold text-slate-900">
                Upcoming Events
              </h1>
              <p className="text-[15px] text-slate-600 mt-1.5">
                Discover concerts, conferences, sports, and theatre shows.
              </p>
            </div>

            <EventFilters onSearch={handleSearch} onReset={loadEvents} />

            {loadingEvents ? (
              <div className="text-center py-12 text-slate-500 text-[15px]">
                Loading events...
              </div>
            ) : events.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-[15px]">
                No events matched your criteria.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {events.map((evt) => (
                  <EventCard
                    key={evt.id}
                    event={evt}
                    isAuthenticated={Boolean(token)}
                    onBook={handleBook}
                    onRequireAuth={() => {
                      showMessage('error', 'Please sign in to book tickets.');
                      setActiveTab('auth');
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && user && (
          <div>
            <div className="mb-6">
              <h1 className="text-[30px] leading-tight font-bold text-slate-900">
                My Bookings
              </h1>
              <p className="text-[15px] text-slate-600 mt-1.5">
                View your ticket reservations and manage eligible cancellations.
              </p>
            </div>
            <MyBookings bookings={bookings} onCancel={handleCancelBooking} />
          </div>
        )}

        {activeTab === 'admin' && user?.role === 'admin' && (
          <div>
            <div className="mb-6">
              <h1 className="text-[30px] leading-tight font-bold text-slate-900">
                Admin Event Management
              </h1>
              <p className="text-[15px] text-slate-600 mt-1.5">
                Create, update, delete events, and allocate additional seats.
              </p>
            </div>
            <AdminPanel
              events={events}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
