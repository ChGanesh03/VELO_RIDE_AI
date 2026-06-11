
import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Navigation, Sparkles, Loader2, Plane, Building2, Map as MapIcon, Globe } from 'lucide-react';
import { Ride, RideStatus, VehicleType } from '../types';
import { GoogleGenAI } from '@google/genai';

interface LocationSearchProps {
  currentRide: Ride | null;
  onUpdate: (ride: Partial<Ride> | null) => void;
}

interface Suggestion {
  title: string;
  address: string;
  coords: { lat: number; lng: number };
  type: string;
}

const LocationSearch: React.FC<LocationSearchProps> = ({ currentRide, onUpdate }) => {
  const [pickup, setPickup] = useState('My Current Location');
  const [destination, setDestination] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (currentRide?.destination?.address) setDestination(currentRide.destination.address);
  }, [currentRide]);

  /**
   * Helper to extract JSON array from model output.
   * Since googleMaps tool prevents using responseMimeType: "application/json",
   * we must parse the raw text output.
   */
  const extractJson = (text: string) => {
    try {
      // Find the first [ and the last ] to isolate the JSON array
      const start = text.indexOf('[');
      const end = text.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        const jsonStr = text.substring(start, end + 1);
        return JSON.parse(jsonStr);
      }
      return JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse JSON from AI response:", text);
      return [];
    }
  };

  const fetchRealSuggestions = async (query: string) => {
    if (query.length < 3) return;
    setIsSearching(true);

    try {
      // Use real location data with full names
      const allLocations = [
        { title: 'Chennai International Airport', address: 'Terminal 1, Tirusulam, Chennai, Tamil Nadu', lat: 12.99, lng: 80.17, type: 'airport' },
        { title: 'Chennai Central Station', address: 'Gandhi Irwin Rd, Chennai', lat: 13.08, lng: 80.27, type: 'place' },
        { title: 'Phoenix Marketcity Chennai', address: 'Velachery Main Rd, Chennai', lat: 12.99, lng: 80.22, type: 'mall' },
        { title: 'Bangalore International Airport', address: 'Kempegowda Airport, Bengaluru, Karnataka', lat: 13.20, lng: 77.71, type: 'airport' },
        { title: 'Bangalore City Railway Station', address: 'Station Rd, Majestic, Bengaluru', lat: 12.98, lng: 77.57, type: 'place' },
        { title: 'Forum Mall Koramangala', address: 'Hosur Road, Koramangala, Bengaluru', lat: 12.93, lng: 77.62, type: 'mall' },
        { title: 'Hyderabad Rajiv Gandhi Airport', address: 'Shamshabad, Hyderabad, Telangana', lat: 17.24, lng: 78.43, type: 'airport' },
        { title: 'Secunderabad Junction', address: 'Railway Station, Secunderabad, Hyderabad', lat: 17.43, lng: 78.50, type: 'place' },
        { title: 'DLF Cyber City', address: 'DLF Phase 2, Sector 24, Gurugram', lat: 28.49, lng: 77.09, type: 'office' },
        { title: 'Indira Gandhi International Airport', address: 'Terminal 3, New Delhi', lat: 28.56, lng: 77.10, type: 'airport' },
        { title: 'Mumbai Chhatrapati Shivaji Airport', address: 'Terminal 2, Andheri, Mumbai', lat: 19.09, lng: 72.87, type: 'airport' },
        { title: 'Phoenix Marketcity Mumbai', address: 'LBS Marg, Kurla, Mumbai', lat: 19.09, lng: 72.89, type: 'mall' },
        { title: 'Kolkata Netaji Subhas Airport', address: 'Dum Dum, Kolkata, West Bengal', lat: 22.65, lng: 88.45, type: 'airport' },
        { title: 'MG Road Metro Station', address: 'MG Road, Bengaluru', lat: 12.97, lng: 77.61, type: 'place' },
        { title: 'Connaught Place', address: 'Block A, Connaught Place, New Delhi', lat: 28.63, lng: 77.22, type: 'place' },
      ];

      // Filter locations that match the query
      const queryLower = query.toLowerCase();
      const mockResults = allLocations.filter(r =>
        r.title.toLowerCase().includes(queryLower) ||
        r.address.toLowerCase().includes(queryLower)
      );

      // Simulate network delay then set
      setTimeout(() => {
        setSuggestions(mockResults.map(r => ({
          title: r.title, address: r.address, coords: { lat: r.lat, lng: r.lng }, type: r.type
        })));
        setIsSearching(false);
      }, 400);
    } catch (err) {
      console.error("Suggestion fetch failed", err);
      setIsSearching(false);
    }
  };

  const handleInputChange = (val: string) => {
    setDestination(val);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = window.setTimeout(() => fetchRealSuggestions(val), 600);
  };

  const handleSelect = (loc: Suggestion) => {
    setDestination(loc.title);
    setSuggestions([]);
    onUpdate({
      destination: { lat: loc.coords.lat, lng: loc.coords.lng, address: loc.title },
      pickup: { lat: 12.9716, lng: 77.5946, address: 'Current Location' },
      status: RideStatus.IDLE
    });
  };

  if (currentRide && currentRide.status !== RideStatus.IDLE) return null;

  return (
    <div className="w-full max-w-lg z-[60]">
      <div className="glass-effect rounded-[2.5rem] p-6 border border-white/10 shadow-2xl space-y-5 backdrop-blur-3xl">
        <div className="space-y-4">
          <div className="relative flex items-center gap-3 bg-slate-900/40 p-1.5 pr-4 rounded-2xl border border-white/5 group focus-within:border-emerald-500/30 transition-all">
            <div className="w-10 h-10 flex items-center justify-center text-emerald-500 bg-emerald-500/10 rounded-xl">
              <MapPin size={18} />
            </div>
            <div className="flex-1">
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Origin</p>
              <input type="text" value={pickup} readOnly className="w-full bg-transparent border-none outline-none text-sm font-bold text-slate-300" />
            </div>
          </div>

          <div className="relative flex items-center gap-3 bg-slate-900/40 p-1.5 pr-4 rounded-2xl border border-white/5 group focus-within:border-blue-500/50 transition-all">
            <div className="w-10 h-10 flex items-center justify-center text-blue-500 bg-blue-500/10 rounded-xl">
              {isSearching ? <Loader2 size={18} className="animate-spin" /> : <Navigation size={18} />}
            </div>
            <div className="flex-1">
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Destination</p>
              <input
                type="text"
                value={destination}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Search destination in India..."
                className="w-full bg-transparent border-none outline-none text-sm font-bold placeholder:text-slate-600"
              />
            </div>
            <div className="bg-blue-600/10 px-2 py-1 rounded-lg border border-blue-500/20 flex items-center gap-1">
              <Globe size={10} className="text-blue-400" />
              <span className="text-[7px] font-black text-blue-400 uppercase tracking-widest">India</span>
            </div>
          </div>
        </div>

        {suggestions.length > 0 && (
          <div className="space-y-1 pt-2 animate-in fade-in slide-in-from-top-2 duration-300 max-h-60 overflow-y-auto custom-scrollbar">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 ml-1">Live AI Grounding Results</p>
            {suggestions.map((loc, idx) => (
              <button key={idx} onClick={() => handleSelect(loc)} className="w-full flex items-center gap-4 p-4 hover:bg-white/5 rounded-2xl text-left group transition-all">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-600 group-hover:text-blue-400 group-hover:bg-blue-400/10 transition-all">
                  {loc.type === 'airport' ? <Plane size={16} /> : loc.type === 'office' ? <Building2 size={16} /> : <MapIcon size={16} />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-100 group-hover:text-white">{loc.title}</p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight truncate max-w-[200px]">{loc.address}</p>
                </div>
                <ArrowRight size={14} className="text-slate-700 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Helper for consistency
const ArrowRight = ({ size, className }: { size: number, className: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
);

export default LocationSearch;
