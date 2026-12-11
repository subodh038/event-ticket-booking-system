import React, { useState } from 'react';
import { BookingItem } from '../types';

interface MyBookingsProps {
  bookings: BookingItem[];
  onCancel: (bookingId: number) => Promise<void>;
}

export const MyBookings: React.FC<MyBookingsProps> = ({
  bookings,
  onCancel,
}) => {
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    try {
      await onCancel(bookingId);
    } finally {
      setCancellingId(null);
    }
  };

  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
        You have not made any bookings yet. Browse upcoming events to book your
        first ticket!
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const eventStarted =
          new Date(booking.event_date).getTime() <= Date.now();
        const canCancel = booking.status === 'confirmed' && !eventStarted;

        return (
          <div
            key={booking.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-[18px] font-bold text-slate-900">
                  {booking.event_name}
                </h3>
                <span className="text-[13px] font-mono text-slate-500">
                  ({booking.event_code})
                </span>
                <span
                  className={`inline-flex items-center px-3 py-0.5 rounded-full text-[13px] font-medium capitalize ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              <p className="text-[15px] text-slate-600">
                {booking.venue} •{' '}
                {new Date(booking.event_date).toLocaleString()}
              </p>

              <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-slate-500 pt-1">
                <span>
                  Tickets:{' '}
                  <strong className="text-slate-800">{booking.tickets}</strong>
                </span>
                <span>
                  Total Price:{' '}
                  <strong className="text-slate-800">
                    ${Number(booking.total_price).toFixed(2)}
                  </strong>
                </span>
                <span>
                  Booked on:{' '}
                  {new Date(booking.booking_date).toLocaleString()}
                </span>
              </div>
            </div>

            {canCancel && (
              <button
                type="button"
                disabled={cancellingId === booking.id}
                onClick={() => handleCancel(booking.id)}
                className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 disabled:opacity-50 transition-colors self-start sm:self-center"
              >
                {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
