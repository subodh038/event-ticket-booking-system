import React, { useState } from 'react';
import { EventItem } from '../types';

interface AdminPanelProps {
  events: EventItem[];
  onCreateEvent: (payload: Omit<EventItem, 'id'>) => Promise<void>;
  onUpdateEvent: (
    id: number,
    payload: Partial<Omit<EventItem, 'id'>>
  ) => Promise<void>;
  onDeleteEvent: (id: number) => Promise<void>;
  onAddSeats: (id: number, seats: number) => Promise<void>;
}

const emptyForm = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  event_date: '',
  ticket_price: '',
  available_seats: '',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}) => {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const toLocalDateTimeInput = (iso: string) => {
    const d = new Date(iso);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        event_code: form.event_code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        event_date: new Date(form.event_date).toISOString(),
        ticket_price: Number(form.ticket_price),
        available_seats: Number(form.available_seats),
      };

      if (editingId !== null) {
        await onUpdateEvent(editingId, payload);
        setEditingId(null);
      } else {
        await onCreateEvent(payload);
      }
      setForm(emptyForm);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (evt: EventItem) => {
    setEditingId(evt.id);
    setForm({
      event_code: evt.event_code,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      event_date: toLocalDateTimeInput(evt.event_date),
      ticket_price: String(evt.ticket_price),
      available_seats: String(evt.available_seats),
    });
  };

  const handleAddSeats = async (eventId: number) => {
    const seats = Number(seatInputs[eventId] || 0);
    await onAddSeats(eventId, seats);
    setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
  };

  return (
    <div className="space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[20px] font-bold text-slate-900">
            {editingId !== null ? 'Update Event' : 'Add New Event'}
          </h2>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Event Code
            </label>
            <input
              type="text"
              required
              value={form.event_code}
              onChange={(e) =>
                setForm((f) => ({ ...f, event_code: e.target.value }))
              }
              placeholder="EVT-2027-01"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Event Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Tech Expo 2027"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Venue
            </label>
            <input
              type="text"
              required
              value={form.venue}
              onChange={(e) =>
                setForm((f) => ({ ...f, venue: e.target.value }))
              }
              placeholder="Grand Convention Hall"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.event_date}
              onChange={(e) =>
                setForm((f) => ({ ...f, event_date: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Price ($)
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.ticket_price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ticket_price: e.target.value }))
                }
                placeholder="75"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Seats
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={form.available_seats}
                onChange={(e) =>
                  setForm((f) => ({ ...f, available_seats: e.target.value }))
                }
                placeholder="100"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? 'Saving...'
                : editingId !== null
                  ? 'Update Event'
                  : 'Create Event'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">
          Manage Events ({events.length})
        </h2>

        {events.length === 0 ? (
          <p className="text-sm text-slate-500">No upcoming events found.</p>
        ) : (
          <div className="space-y-3">
            {events.map((evt) => (
              <div
                key={evt.id}
                className="border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900">
                      {evt.name}
                    </span>
                    <span className="text-xs font-mono text-slate-500">
                      {evt.event_code}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
                      {evt.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {evt.venue} • {new Date(evt.event_date).toLocaleString()} •{' '}
                    ${Number(evt.ticket_price).toFixed(2)} •{' '}
                    <strong>{evt.available_seats}</strong> seats available
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="+ Seats"
                      value={seatInputs[evt.id] || ''}
                      onChange={(e) =>
                        setSeatInputs((prev) => ({
                          ...prev,
                          [evt.id]: e.target.value,
                        }))
                      }
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeats(evt.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition-colors"
                    >
                      Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(evt)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEvent(evt.id)}
                    className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
