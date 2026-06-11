
export enum RideStatus {
  IDLE = 'IDLE',
  SEARCHING = 'SEARCHING',
  MATCHED = 'MATCHED',
  PICKUP = 'PICKUP',
  EN_ROUTE = 'EN_ROUTE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  SCHEDULED = 'SCHEDULED',
  NEGOTIATING = 'NEGOTIATING',
  // Fix: Added SOS_ACTIVE status for emergency alerts
  SOS_ACTIVE = 'SOS_ACTIVE'
}

export enum VehicleType {
  BIKE = 'BIKE',
  AUTO = 'AUTO',
  CAR = 'CAR',
  PREMIUM = 'PREMIUM'
}

export type ViewMode = 'RIDER' | 'DRIVER' | 'ADMIN';
export type UserRole = ViewMode;

export interface Location {
  lat: number;
  lng: number;
  address?: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  rating: number;
  authStatus: 'authenticated' | 'unauthenticated';
  genderPreference?: 'any' | 'female';
  numberMasking: boolean;
  insuranceEnabled: boolean;
  isSubscriptionActive: boolean;
  // Fix: Added trustedContacts for SOS functionality as used in App.tsx
  trustedContacts?: { name: string; phone: string }[];
  isDriverOnline?: boolean;
}

export interface Driver {
  id: string;
  name: string;
  vehicle: string;
  plate: string;
  rating: number;
  location: Location;
  identityVerified: boolean;
  isOnline: boolean;
  earningsToday: number;
}

export interface Ride {
  id: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  userRating?: number;
  driver?: Driver;
  pickup: Location;
  destination: Location;
  fare: number;
  vehicleType: VehicleType;
  status: RideStatus;
  distance?: number; // in km
  duration?: number; // in mins
  polyline?: string;
  safetyAlertSent: boolean;
  co2Saved: number;
  scheduledTime?: Date;
  counterOffer?: number;
  isNegotiable: boolean;
  surgeMultiplier?: number;
  // Fix: Added baseFare and isEcoRoute properties used for fare logic and UI toggles
  baseFare?: number;
  isEcoRoute?: boolean;
}

export interface VoiceSession {
  id: string;
  startTime: Date;
  transcripts: { role: 'user' | 'model'; text: string }[];
}
