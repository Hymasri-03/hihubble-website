import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Map,
  MapPin,
  Minus,
  Plus,
  X,
} from 'lucide-react';

const CITY_FILTERS = [
  'Hyderabad',
  'Bengaluru',
  'Mumbai',
  'New Delhi',
  'Goa',
  'New York',
  'London',
  'Paris',
  'Dubai',
  'Tokyo',
];

const LOCATION_CATALOG = [
  {
    id: 'loc-hitech-city',
    name: 'Hitech City',
    address: 'Madhapur, Hyderabad, Telangana, India',
    city: 'Hyderabad',
    lat: 17.4435,
    lng: 78.3772,
  },
  {
    id: 'loc-jubilee-hills',
    name: 'Jubilee Hills',
    address: 'Jubilee Hills, Hyderabad, Telangana, India',
    city: 'Hyderabad',
    lat: 17.4326,
    lng: 78.4071,
  },
  {
    id: 'loc-bengaluru',
    name: 'Bengaluru',
    address: 'Bengaluru, Karnataka, India',
    city: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
  },
  {
    id: 'loc-marine-drive',
    name: 'Marine Drive',
    address: 'Marine Drive, Mumbai, Maharashtra, India',
    city: 'Mumbai',
    lat: 18.9432,
    lng: 72.8235,
  },
  {
    id: 'loc-india-gate',
    name: 'India Gate',
    address: 'Kartavya Path, New Delhi, Delhi, India',
    city: 'New Delhi',
    lat: 28.6129,
    lng: 77.2295,
  },
  {
    id: 'loc-baga-beach',
    name: 'Baga Beach',
    address: 'Baga, North Goa, Goa, India',
    city: 'Goa',
    lat: 15.5553,
    lng: 73.7517,
  },
  {
    id: 'loc-charminar',
    name: 'Charminar',
    address: 'Charminar Rd, Hyderabad, Telangana, India',
    city: 'Hyderabad',
    lat: 17.3616,
    lng: 78.4747,
  },
  {
    id: 'loc-indiranagar',
    name: 'Indiranagar',
    address: 'Indiranagar, Bengaluru, Karnataka, India',
    city: 'Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    id: 'loc-bandra-bandstand',
    name: 'Bandra Bandstand',
    address: 'Bandra West, Mumbai, Maharashtra, India',
    city: 'Mumbai',
    lat: 19.0445,
    lng: 72.8203,
  },
  {
    id: 'loc-connaught-place',
    name: 'Connaught Place',
    address: 'Connaught Place, New Delhi, Delhi, India',
    city: 'New Delhi',
    lat: 28.6315,
    lng: 77.2167,
  },
  {
    id: 'loc-times-square',
    name: 'Times Square',
    address: 'Manhattan, New York, NY, USA',
    city: 'New York',
    lat: 40.758,
    lng: -73.9855,
  },
  {
    id: 'loc-tower-bridge',
    name: 'Tower Bridge',
    address: 'Tower Bridge Rd, London, UK',
    city: 'London',
    lat: 51.5055,
    lng: -0.0754,
  },
  {
    id: 'loc-eiffel-tower',
    name: 'Eiffel Tower',
    address: 'Champ de Mars, Paris, France',
    city: 'Paris',
    lat: 48.8584,
    lng: 2.2945,
  },
  {
    id: 'loc-burj-khalifa',
    name: 'Burj Khalifa',
    address: 'Downtown Dubai, Dubai, UAE',
    city: 'Dubai',
    lat: 25.1972,
    lng: 55.2744,
  },
  {
    id: 'loc-shibuya',
    name: 'Shibuya Crossing',
    address: 'Shibuya City, Tokyo, Japan',
    city: 'Tokyo',
    lat: 35.6595,
    lng: 139.7004,
  },
];

export function AddLocationSheet({ open, onClose, selectedLocation, onSelectLocation }) {
  const mapRef = useRef(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [activeCity, setActiveCity] = useState('');
  const [mapMode, setMapMode] = useState(false);

  // Interactive Map Pin state
  const [pinPos, setPinPos] = useState({ x: 52, y: 48 });
  const [mapZoom, setMapZoom] = useState(1);
  const [customPinLabel, setCustomPinLabel] = useState('Hitech City, Hyderabad');

  useEffect(() => {
    if (!open) {
      setMapMode(false);
      return;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (mapMode) {
          setMapMode(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, mapMode, onClose]);

  const filteredLocations = useMemo(() => {
    const q = (appliedQuery || searchInput).trim().toLowerCase();
    return LOCATION_CATALOG.filter((loc) => {
      if (activeCity && loc.city.toLowerCase() !== activeCity.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q)
      );
    });
  }, [appliedQuery, searchInput, activeCity]);

  if (!open) return null;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveCity('');
    setAppliedQuery(searchInput.trim());
  };

  const handleCityClick = (city) => {
    if (activeCity === city) {
      setActiveCity('');
    } else {
      setActiveCity(city);
      setSearchInput('');
      setAppliedQuery('');
    }
  };

  const handleSelectItem = (loc) => {
    if (selectedLocation?.name === loc.name) {
      onSelectLocation(null);
      return;
    }
    onSelectLocation({
      name: loc.name,
      address: loc.address,
    });
    onClose();
  };

  const handleMapClick = (e) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const xPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
    setPinPos({ x: xPct, y: yPct });
    const lat = (55 - (yPct / 100) * 90).toFixed(4);
    const lng = ((xPct / 100) * 260 - 110).toFixed(4);
    setCustomPinLabel(`Pinned Spot (${lat}°, ${lng}°)`);
  };

  const handleConfirmMapPin = () => {
    const label = customPinLabel.trim() || 'Pinned Location';
    onSelectLocation({
      name: label,
      address: 'Selected on Map',
    });
    setMapMode(false);
    onClose();
  };

  const customQueryClean = searchInput.trim();
  const showCustomQueryOption =
    customQueryClean.length > 0 &&
    !filteredLocations.some((l) => l.name.toLowerCase() === customQueryClean.toLowerCase());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add Location to HUBB"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet-slide-up flex max-h-[84vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-cosmic-surface"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {mapMode ? (
              <button
                type="button"
                onClick={() => setMapMode(false)}
                aria-label="Back to locations list"
                className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-[#F3EEFF] text-[#7C3AED] hover:bg-[#EDE9FE] dark:bg-cosmic-elevated dark:text-cosmic-accent"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3EEFF] text-[#EC4899] dark:bg-cosmic-elevated">
                <MapPin className="h-4 w-4 fill-[#EC4899] text-[#EC4899]" aria-hidden="true" />
              </span>
            )}
            <h2 className="font-display text-base font-bold text-[#1E1B4B] dark:text-white">
              {mapMode ? 'Choose on Map' : 'Add Location to HUBB'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close location picker"
            className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-gray-600 transition hover:bg-gray-200 dark:bg-cosmic-elevated dark:text-cosmic-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mapMode ? (
          /* Interactive Map Pin Picker View */
          <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-6 sm:px-6">
            <div
              ref={mapRef}
              onClick={handleMapClick}
              className="relative h-72 w-full cursor-crosshair overflow-hidden rounded-2xl border border-purple-200 bg-gradient-to-br from-[#DBEAFE] via-[#E0E7FF] to-[#EDE9FE] dark:border-cosmic-border dark:from-cosmic-elevated dark:to-cosmic-bg"
            >
              {/* Stylized Map Grid & Roads */}
              <div
                className="absolute inset-0 transition-transform duration-150"
                style={{
                  transform: `scale(${mapZoom})`,
                  backgroundImage:
                    'linear-gradient(to right, rgba(124,58,237,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(124,58,237,0.12) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              >
                <div className="absolute left-[18%] top-[24%] h-24 w-40 rounded-full bg-emerald-200/50 blur-sm dark:bg-emerald-900/30" />
                <div className="absolute bottom-[18%] right-[16%] h-28 w-44 rounded-full bg-sky-200/60 blur-sm dark:bg-sky-900/30" />
                <div className="absolute left-0 right-0 top-[48%] h-1.5 -rotate-3 bg-white/75 dark:bg-white/20" />
                <div className="absolute bottom-0 top-0 left-[52%] w-1.5 rotate-6 bg-white/75 dark:bg-white/20" />
              </div>

              {/* Dropped Pin */}
              <div
                style={{ left: `${pinPos.x}%`, top: `${pinPos.y}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full transition-all duration-150"
              >
                <div className="flex flex-col items-center">
                  <span className="mb-1 whitespace-nowrap rounded-full bg-[#1E1B4B]/85 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                    {customPinLabel}
                  </span>
                  <MapPin className="h-8 w-8 fill-[#EC4899] text-white drop-shadow-md" />
                </div>
              </div>

              {/* Map Zoom Controls */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-3 right-3 flex flex-col gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
                  aria-label="Zoom in map"
                  className="focus-ring flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#1E1B4B] shadow-md hover:bg-purple-50 dark:bg-cosmic-surface dark:text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
                  aria-label="Zoom out map"
                  className="focus-ring flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#1E1B4B] shadow-md hover:bg-purple-50 dark:bg-cosmic-surface dark:text-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <input
                type="text"
                value={customPinLabel}
                onChange={(e) => setCustomPinLabel(e.target.value)}
                placeholder="Name this pinned location..."
                className="focus-ring flex-1 rounded-xl border border-gray-200 bg-[#FAFAFE] px-4 py-2.5 text-sm text-[#1E1B4B] dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
              />
              <button
                type="button"
                onClick={handleConfirmMapPin}
                className="focus-ring rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6333EA] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105"
              >
                Use This Location
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Search + Choose on Map + City Filter Row */}
            <div className="shrink-0 space-y-3 px-5 pb-3 sm:px-6">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    if (!e.target.value.trim()) {
                      setAppliedQuery('');
                    }
                  }}
                  placeholder="Search city, place, landmark, restaurant..."
                  aria-label="Search location"
                  className="focus-ring flex-1 rounded-xl border border-gray-200/90 bg-white px-4 py-2.5 text-sm text-[#1E1B4B] placeholder:text-gray-400 dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white dark:placeholder:text-cosmic-muted/70"
                />
                <button
                  type="submit"
                  className="focus-ring rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6333EA] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
                >
                  Search
                </button>
              </form>

              {/* Choose on Map Card */}
              <button
                type="button"
                onClick={() => setMapMode(true)}
                className="focus-ring flex w-full items-center justify-between gap-3 rounded-2xl border border-purple-200 bg-[#F4F1FF] px-4 py-3 text-left transition hover:bg-[#ECE7FF] dark:border-cosmic-border dark:bg-cosmic-elevated/80 dark:hover:bg-cosmic-elevated"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-white shadow-sm">
                    <Map className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1E1B4B] dark:text-white">
                      Choose on Map
                    </p>
                    <p className="truncate text-xs text-[#6B7280] dark:text-cosmic-muted">
                      Move map or drop a pin anywhere in the world
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#7C3AED] dark:text-cosmic-accent" />
              </button>

              {/* City Quick Filters */}
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
                {CITY_FILTERS.map((city) => {
                  const isSelected = activeCity === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => handleCityClick(city)}
                      className={`focus-ring shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        isSelected
                          ? 'border border-[#7C3AED] bg-[#F3EEFF] text-[#7C3AED] dark:border-cosmic-accent dark:bg-cosmic-elevated dark:text-cosmic-accent'
                          : 'border border-transparent text-[#4B5563] hover:bg-purple-50 dark:text-cosmic-muted dark:hover:bg-cosmic-elevated/60'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Locations List */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-6">
              <div className="divide-y divide-gray-100 dark:divide-cosmic-border/60">
                {showCustomQueryOption && (
                  <div className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3EEFF] dark:bg-cosmic-elevated">
                        <MapPin className="h-4 w-4 fill-[#EC4899] text-[#EC4899]" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1E1B4B] dark:text-white">
                          {customQueryClean}
                        </p>
                        <p className="truncate text-xs text-[#6B7280] dark:text-cosmic-muted">
                          Use custom location
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectItem({ name: customQueryClean, address: 'Custom Location' })
                      }
                      className="focus-ring shrink-0 rounded-full bg-[#7C3AED] px-5 py-1.5 text-xs font-bold text-white hover:bg-[#6D28D9]"
                    >
                      Select
                    </button>
                  </div>
                )}

                {filteredLocations.map((loc) => {
                  const isSelected = selectedLocation?.name === loc.name;
                  return (
                    <div
                      key={loc.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3EEFF] dark:bg-cosmic-elevated">
                          <MapPin
                            className="h-4 w-4 fill-[#EC4899] text-[#EC4899]"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#1E1B4B] dark:text-white">
                            {loc.name}
                          </p>
                          <p className="truncate text-xs text-[#6B7280] dark:text-cosmic-muted">
                            {loc.address}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectItem(loc)}
                        className={`focus-ring shrink-0 rounded-full px-5 py-1.5 text-xs font-bold text-white transition active:scale-95 ${
                          isSelected
                            ? 'inline-flex items-center gap-1 bg-[#16A34A] hover:bg-[#15803D]'
                            : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Selected
                          </>
                        ) : (
                          'Select'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
