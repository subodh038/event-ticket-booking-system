import React, { useState } from 'react';
import { EventSearchParams } from '../types';

interface EventFiltersProps {
  onSearch: (params: EventSearchParams) => void;
  onReset: () => void;
}

export const EventFilters: React.FC<EventFiltersProps> = ({
  onSearch,
  onReset,
}) => {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      name: name || undefined,
      venue: venue || undefined,
      category: category || undefined,
      startDate: startDate
        ? new Date(`${startDate}T00:00:00`).toISOString()
        : undefined,
      endDate: endDate
        ? new Date(`${endDate}T23:59:59`).toISOString()
        : undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
    });
  };

  const handleClear = () => {
    setName('');
    setVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    onReset();
  };

  const inputClass =
    'w-full h-11 rounded-lg border border-slate-300 px-3.5 text-[14px] text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100';
  const labelClass = 'block text-[13px] font-medium text-slate-700 mb-1.5';

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm mb-8"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-12 gap-4 items-end">
        <div className="xl:col-span-2">
          <label className={labelClass}>Event Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Search by name..."
            className={inputClass}
          />
        </div>

        <div className="xl:col-span-2">
          <label className={labelClass}>Venue</label>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Search by venue..."
            className={inputClass}
          />
        </div>

        <div className="xl:col-span-2">
          <label className={labelClass}>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={`${inputClass} bg-white`}
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div className="xl:col-span-2 grid grid-cols-2 gap-2.5">
          <div>
            <label className={labelClass}>Min ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full h-11 rounded-lg border border-slate-300 px-3 text-[14px] text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className={labelClass}>Max ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="500"
              className="w-full h-11 rounded-lg border border-slate-300 px-3 text-[14px] text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="xl:col-span-2">
          <label className={labelClass}>From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="xl:col-span-2">
          <label className={labelClass}>To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleClear}
          className="h-10 px-5 rounded-lg border border-slate-300 text-slate-700 text-[14px] font-medium hover:bg-slate-100 transition-colors"
        >
          Reset
        </button>
        <button
          type="submit"
          className="h-10 px-6 rounded-lg bg-indigo-600 text-white text-[14px] font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
        >
          Search Events
        </button>
      </div>
    </form>
  );
};
