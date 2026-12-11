import React, { useState } from 'react';
import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  isAuthenticated: boolean;
  onBook: (eventId: number, tickets: number) => Promise<void>;
  onRequireAuth: () => void;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  isAuthenticated,
  onBook,
  onRequireAuth,
}) => {
  const [tickets, setTickets] = useState(1);
  const [booking, setBooking] = useState(false);

  const isPast = new Date(event.event_date).getTime() <= Date.now();
  const isSoldOut = event.available_seats <= 0;
  const isDisabled = isPast || isSoldOut || booking;

  const handleBookClick = async () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setBooking(true);
    try {
      await onBook(event.id, tickets);
      setTickets(1);
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="h-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between hover:border-indigo-300 hover:shadow-md transition-all">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-[13px] font-medium bg-indigo-50 text-indigo-700 capitalize">
            {event.category}
          </span>
          <span className="text-[13px] font-mono text-slate-500">
            {event.event_code}
          </span>
        </div>

        <h3 className="text-[19px] leading-snug font-bold text-slate-900 mb-1.5">
          {event.name}
        </h3>
        <p className="text-[15px] text-slate-600 mb-4">{event.venue}</p>

        <div className="space-y-2.5 text-[14px] text-slate-600 border-t border-slate-100 pt-4">
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Date & Time</span>
            <span className="font-medium text-slate-800 text-right">
              {new Date(event.event_date).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Ticket Price</span>
            <span className="text-[15px] font-semibold text-slate-900">
              ${Number(event.ticket_price).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">Available Seats</span>
            <span
              className={`font-semibold ${
                isSoldOut ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {isSoldOut ? 'Sold Out' : event.available_seats}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor={`qty-${event.id}`}
            className="text-[13px] font-medium text-slate-600"
          >
            Qty
          </label>
          <input
            id={`qty-${event.id}`}
            type="number"
            min={1}
            max={Math.max(1, event.available_seats)}
            step={1}
            disabled={isPast || isSoldOut}
            value={tickets}
            onChange={(e) =>
              setTickets(Math.max(1, Number(e.target.value) || 1))
            }
            className="w-20 h-10 rounded-lg border border-slate-300 px-2.5 text-[14px] text-center focus:border-indigo-500 focus:outline-none disabled:bg-slate-100"
          />
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={handleBookClick}
          className="flex-1 h-10 rounded-lg bg-indigo-600 px-4 text-[14px] font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
        >
          {isPast
            ? 'Event Started'
            : isSoldOut
              ? 'Sold Out'
              : booking
                ? 'Booking...'
                : 'Book'}
        </button>
      </div>
    </div>
  );
};
