import React, { useEffect, useMemo, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { ArrowLeft, ArrowRight, MapPin, Search, Upload, X } from 'lucide-react';
import { apiJson } from '../../api';

const phases = ['Basic Info', 'Time'];
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function dateTimeParts(value) {
  if (!value) return { date: '', time: '' };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: '', time: '' };
  const pad = (number) => String(number).padStart(2, '0');
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
}

function localDateTimeToIso(date, time) {
  return new Date(`${date}T${time}:00`).toISOString();
}

function nextDate(date) {
  const value = new Date(`${date}T00:00:00`);
  value.setDate(value.getDate() + 1);
  const pad = (number) => String(number).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

function previousDate(date) {
  const value = new Date(`${date}T00:00:00`);
  value.setDate(value.getDate() - 1);
  const pad = (number) => String(number).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

function LocationSearch({ value, onChange, onSelect }) {
  const places = useMapsLibrary('places');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (!places || value.trim().length < 3) {
      setSuggestions([]);
      return undefined;
    }

    let isCurrent = true;
    const timeout = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError('');
      try {
        const response = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({ input: value });
        if (isCurrent) setSuggestions(response.suggestions ?? []);
      } catch {
        if (isCurrent) setSearchError('Google Places suggestions could not be loaded.');
      } finally {
        if (isCurrent) setIsSearching(false);
      }
    }, 250);

    return () => {
      isCurrent = false;
      window.clearTimeout(timeout);
    };
  }, [places, value]);

  const chooseSuggestion = async (suggestion) => {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;
    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
      const location = place.location;
      if (!location) {
        setSearchError('Google Maps did not return coordinates for that place.');
        return;
      }
      onSelect({
        location_name: place.formattedAddress || place.displayName?.text || prediction.text.toString(),
        latitude: location.lat(),
        longitude: location.lng(),
      });
      setSuggestions([]);
      setSearchError('');
    } catch {
      setSearchError('That place could not be selected. Try another suggestion.');
    }
  };

  return (
    <div className="relative mt-2">
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <Search className="h-5 w-5 shrink-0 text-slate-400" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Search for a place..."
          aria-label="Search for a pin location"
          autoComplete="off"
          className="w-full bg-transparent text-sm text-slate-700 outline-none"
        />
      </div>
      {suggestions.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {suggestions.map((suggestion, index) => (
            <li key={`${suggestion.placePrediction?.placeId ?? 'place'}-${index}`}>
              <button
                type="button"
                onClick={() => chooseSuggestion(suggestion)}
                className="w-full px-4 py-3 text-left text-sm text-slate-700 hover:bg-violet-50"
              >
                {suggestion.placePrediction?.text?.toString()}
              </button>
            </li>
          ))}
        </ul>
      )}
      {isSearching && <p className="mt-1 text-xs text-slate-500">Searching places…</p>}
      {searchError && <p role="alert" className="mt-1 text-xs text-red-600">{searchError}</p>}
    </div>
  );
}

export default function CreatePin({ onClose, mode = 'create', pin, onSave }) {
  const isEditing = mode === 'edit';
  const initialStart = useMemo(() => dateTimeParts(pin?.starts_at), [pin?.starts_at]);
  const initialEnd = useMemo(() => dateTimeParts(pin?.ends_at), [pin?.ends_at]);
  const initialEndDate = pin?.endDate ?? (pin?.is_all_day && initialEnd.date ? previousDate(initialEnd.date) : initialEnd.date) ?? '';
  const [title, setTitle] = useState(pin?.title ?? pin?.label ?? '');
  const [description, setDescription] = useState(pin?.description ?? '');
  const [image, setImage] = useState(pin?.image_url ?? '');
  const [imageFile, setImageFile] = useState(null);
  const [locationName, setLocationName] = useState(pin?.location_name ?? '');
  const [latitude, setLatitude] = useState(pin?.latitude ?? null);
  const [longitude, setLongitude] = useState(pin?.longitude ?? null);
  const [date, setDate] = useState(pin?.date ?? initialStart.date);
  const [endDate, setEndDate] = useState(
    initialEndDate
  );
  const [startTime, setStartTime] = useState(pin?.startTime ?? initialStart.time);
  const [endTime, setEndTime] = useState(pin?.endTime ?? initialEnd.time);
  const [isAllDay, setIsAllDay] = useState(pin?.is_all_day ?? false);
  const isMultiDay = Boolean(endDate && date && endDate !== date);
  const hasTime = !isAllDay && !isMultiDay;
  const [phase, setPhase] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const hasUnsavedChanges =
    title !== (pin?.title ?? pin?.label ?? '') ||
    description !== (pin?.description ?? '') ||
    imageFile !== null ||
    locationName !== (pin?.location_name ?? '') ||
    latitude !== (pin?.latitude ?? null) ||
    longitude !== (pin?.longitude ?? null) ||
    date !== (pin?.date ?? initialStart.date) ||
    startTime !== (pin?.startTime ?? initialStart.time) ||
    endTime !== (pin?.endTime ?? initialEnd.time) ||
    isAllDay !== (pin?.is_all_day ?? false) ||
    endDate !== initialEndDate;

  const handleClose = () => {
    if (!hasUnsavedChanges || window.confirm('You have unsaved changes. Are you sure you want to exit?')) {
      onClose();
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setError('Photo must be a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Photo must be 5 MB or smaller.');
      return;
    }
    setError('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setError('');
    if (!title.trim()) return setError('Enter a title for this pin.');
    if (!date) return setError('Choose a date.');
    if (hasTime && (!startTime || !endTime)) {
      return setError('Enter both a start and end time:');
    }
    if (!endDate) return setError('Choose an end date');

    let startsAt;
    let endsAt;
    try {
      startsAt = localDateTimeToIso(date, hasTime ? startTime : '00:00');
      endsAt = localDateTimeToIso(hasTime ? endDate : nextDate(endDate), hasTime ? endTime : '00:00');
    } catch {
      return setError('Enter a valid date and time.');
    }
    if (new Date(startsAt).getTime() >= new Date(endsAt).getTime()) {
      return setError('The end time must be after the start time.');
    }

    const body = {
      title: title.trim(),
      description: description.trim() || null,
      location_name: locationName,
      latitude,
      longitude,
      starts_at: startsAt,
      ends_at: endsAt,
      is_all_day: !hasTime,
    };

    setIsSaving(true);
    try {
      let requestBody = JSON.stringify(body);
      let headers = { 'Content-Type': 'application/json' };
      if (imageFile) {
        const formData = new FormData();
        Object.entries(body).forEach(([key, value]) => {
          if (value !== null && value !== undefined) formData.append(key, String(value));
          else if (key === 'description') formData.append(key, '');
        });
        formData.append('image', imageFile);
        requestBody = formData;
        headers = {};
      }
      const savedPin = await apiJson(isEditing ? `/pins/${pin.id}` : '/pins', {
        method: isEditing ? 'PATCH' : 'POST',
        headers,
        body: requestBody,
      });
      const savedStart = dateTimeParts(savedPin.starts_at);
      const savedEnd = dateTimeParts(savedPin.ends_at);
      onSave?.({
        ...pin,
        ...savedPin,
        key: savedPin.id,
        label: savedPin.title,
        image: savedPin.image_url ?? pin?.image_url ?? pin?.image ?? '/isometric-3d-map.png',
        date: savedStart.date,
        endDate: savedPin.is_all_day ? previousDate(savedEnd.date) : savedEnd.date,
        startTime: savedStart.time,
        endTime: savedEnd.time,
      });
      onClose();
    } catch (requestError) {
      setError(requestError.message || 'The pin could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY || ''}>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
        <div className="max-h-[calc(100dvh-2rem)] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MapPin className="h-6 w-6 text-violet-600" />
              <h2 className="text-2xl font-bold text-[#1f2757]">{isEditing ? 'Edit Pin' : 'Create New Pin'}</h2>
            </div>
            <button type="button" onClick={handleClose} aria-label="Close Modal" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            {phases.map((name, index) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setError('');
                  setPhase(index);
                }}
                aria-current={index === phase ? 'step' : undefined}
                className="flex w-full flex-col gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <div className="flex items-center gap-2">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${index === phase ? 'bg-violet-600 text-white' : 'bg-violet-50 text-slate-400'}`}>{index + 1}</div>
                  <span className={`text-sm font-medium ${index === phase ? 'text-violet-700' : 'text-slate-400'}`}>{name}</span>
                </div>
                <div className={`h-1 rounded-full ${index === phase ? 'bg-violet-600' : 'bg-violet-100'}`} />
              </button>
            ))}
          </div>

          {phase === 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-[#F8F6FF] p-5">
                <h3 className="mb-3 text-lg font-bold text-[#1f2757]">Where is your pin?</h3>
                <div className="flex min-h-20 items-center gap-3 rounded-xl border border-violet-100 bg-white px-4 py-3">
                  <MapPin className="h-5 w-5 shrink-0 text-violet-500" />
                  <p className="text-sm text-slate-600">{locationName || 'Choose a location from the suggestions.'}</p>
                </div>
                <div className="mt-5">
                  <label className="relative flex h-36 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed border-violet-200 bg-white">
                    {image ? (
                      <img src={image} alt="Pin photo preview" className="absolute inset-0 h-full w-full object-cover" />
                    ) : (
                      <Upload className="h-9 w-9 text-violet-500" />
                    )}
                    <span className="relative rounded-lg bg-white/90 px-3 py-2 text-sm font-medium text-violet-700">
                      {image ? 'Change photo' : 'Upload a photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="Upload a pin photo"
                      onChange={handleImageChange}
                      className="sr-only"
                    />
                  </label>
                  <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP, up to 5 MB.</p>
                </div>
                <label className="mt-5 block text-sm font-semibold text-[#1f2757]">Location <span className="text-red-500">*</span></label>
                {GOOGLE_MAPS_API_KEY ? (
                  <LocationSearch
                    value={locationName}
                    onChange={(value) => {
                      setLocationName(value);
                      setLatitude(null);
                      setLongitude(null);
                    }}
                    onSelect={(place) => {
                      setLocationName(place.location_name);
                      setLatitude(place.latitude);
                      setLongitude(place.longitude);
                    }}
                  />
                ) : (
                  <p role="alert" className="mt-2 text-sm text-red-600">Set VITE_GOOGLE_MAPS_API_KEY in the frontend environment to search places.</p>
                )}
              </div>

              <div className="flex flex-col gap-5 py-2">
                <div>
                  <h3 className="text-lg font-bold text-[#1f2757]">Pin details</h3>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1f2757]">Pin Title <span className="text-red-500">*</span></label>
                  <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Du Bois library" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100" />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#1f2757]">Description</label>
                  <textarea rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What's happening here?" className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100" />
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl bg-[#F8F6FF] p-5">
              <h3 className="mb-4 text-lg font-bold text-[#1f2757]">Date and time</h3>
              <label className="mb-2 block text-sm font-semibold text-[#1f2757]">Date <span className="text-red-500">*</span></label>
              <input type="date" value={date} onChange={(event) => {
                const nextStartDate = event.target.value;
                setDate(nextStartDate);
                if (!endDate || endDate < nextStartDate) setEndDate(nextStartDate);
              }} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-[inherit] text-slate-700" />
              <label className="mt-4 block text-sm font-semibold text-[#1f2757]">
                End date
                <input
                  type="date"
                  value={endDate}
                  min={date || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="mt-2 block rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-[inherit] text-slate-700"
                />
              </label>
              <label className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={isAllDay || isMultiDay} disabled={isMultiDay} onChange={(event) => setIsAllDay(event.target.checked)} className="accent-violet-600" />
                {isMultiDay ? 'Multi-day · all day' : 'All day'}
              </label>
              {hasTime && (
  <div className="mt-4 flex flex-wrap gap-4">
    <label className="flex flex-col gap-2 text-sm font-semibold text-[#1f2757]">
      From Time
      <input
        type="time"
        value={startTime}
        onChange={(event) => setStartTime(event.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-[inherit] text-slate-700"
      />
    </label>

    <label className="flex flex-col gap-2 text-sm font-semibold text-[#1f2757]">
      To Time
      <input
        type="time"
        value={endTime}
        onChange={(event) => setEndTime(event.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-[inherit] text-slate-700"
      />
    </label>
  </div>
)}
              {isMultiDay && <p className="mt-3 text-sm text-slate-500">This event runs all day from the start date through the end date.</p>}
            </div>
          )}

          {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
            <button type="button" onClick={() => { setError(''); setPhase(0); }} className={`flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white ${phase === 0 ? 'invisible' : ''}`}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <div className="ml-auto flex gap-3">
              {phase === 0 ? (
                <button type="button" onClick={() => { setError(''); setPhase(1); }} className="flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white">
                  Next <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button type="button" onClick={handleSave} disabled={isSaving} className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">
                  {isSaving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </APIProvider>
  );
}
