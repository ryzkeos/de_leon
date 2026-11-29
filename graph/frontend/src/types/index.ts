export type SportType =
  | 'tennis'
  | 'basketball'
  | 'football'
  | 'volleyball'
  | 'badminton'
  | 'squash'
  | 'padel'
  | 'pickleball'
  | 'table_tennis'
  | 'handball'
  | 'futsal'
  | 'cricket'
  | 'rugby'
  | 'hockey'
  | 'netball'
  | 'other';

export type CourtSurface =
  | 'hard'
  | 'clay'
  | 'grass'
  | 'artificial_grass'
  | 'wood'
  | 'synthetic'
  | 'concrete'
  | 'asphalt'
  | 'carpet'
  | 'other';

export type CourtType =
  | 'indoor'
  | 'outdoor'
  | 'covered';

export type Amenity =
  | 'lights'
  | 'heating'
  | 'air_conditioning'
  | 'changing_rooms'
  | 'showers'
  | 'lockers'
  | 'parking'
  | 'water_fountain'
  | 'seating'
  | 'scoreboard'
  | 'net'
  | 'hoops'
  | 'goals'
  | 'lines_marked'
  | 'equipment_rental'
  | 'coaching_available'
  | 'wifi'
  | 'cafe'
  | 'pro_shop';

export type BookingStatus =
  | 'available'
  | 'booked'
  | 'maintenance'
  | 'unavailable'
  | 'reserved';

export type UserRole =
  | 'user'
  | 'court_owner'
  | 'admin';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Address {
  street: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface Court {
  id: string;
  name: string;
  description?: string;
  sportType: SportType;
  courtType: CourtType;
  surface: CourtSurface;
  address: Address;
  coordinates: Coordinates;
  amenities: Amenity[];
  images: string[];
  hourlyRate: number;
  currency: string;
  openingHours: OpeningHours;
  contactPhone?: string;
  contactEmail?: string;
  website?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  averageRating?: number;
  reviewCount?: number;
  isVerified: boolean;
}

export interface OpeningHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

export interface DayHours {
  open: string; // HH:mm
  close: string; // HH:mm
  isClosed: boolean;
}

export interface TimeSlot {
  id: string;
  courtId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: BookingStatus;
  price: number;
  bookedBy?: string;
  bookingId?: string;
}

export interface Booking {
  id: string;
  courtId: string;
  courtName: string;
  courtImage?: string;
  courtLocation?: string;
  courtSportType?: SportType;
  userId: string;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed';
  paymentMethod?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  courtId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1-5
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface SportInfo {
  type: SportType;
  name: string;
  description: string;
  rules: string;
  equipment: string[];
  courtDimensions: {
    length: number;
    width: number;
    unit: 'm' | 'ft';
  };
  playersPerTeam?: number;
  popularCountries: string[];
  olympicSince?: number;
  governingBody: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  phone?: string;
  dateOfBirth?: string;
  preferredSports: SportType[];
  createdAt: string;
  updatedAt: string;
}

export interface SearchFilters {
  sportType?: SportType;
  courtType?: CourtType;
  surface?: CourtSurface;
  amenities?: Amenity[];
  priceMin?: number;
  priceMax?: number;
  date?: string;
  startTime?: string;
  endTime?: string;
  radius?: number; // km
  coordinates?: Coordinates;
  isVerified?: boolean;
  hasAvailability?: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
// Map and directions
export type TravelMode = 'walk' | 'drive';

export interface RouteStep {
  instruction: string;
  maneuver: string;
  distanceM: number;
  durationS: number;
  name: string;
  lat: number;
  lng: number;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  snapLat: number;
  snapLng: number;
  offsetM: number;
}

export interface RoadRoute {
  mode: TravelMode;
  optimize: 'distance' | 'time';
  distanceM: number;
  durationS: number;
  roadDistanceM: number;
  straightM: number;
  start: RoutePoint;
  end: RoutePoint & { name: string };
  geometry: [number, number][];
  steps: RouteStep[];
}

export interface NearbyCourt {
  id: string;
  name: string;
  sportType: SportType;
  courtType: CourtType;
  hourlyRate: number;
  currency: string;
  address: Address;
  coordinates: Coordinates;
  images: string[];
  isVerified: boolean;
  averageRating?: number;
  reviewCount?: number;
  distanceM: number;
  durationS: number;
  straightM: number;
}

export interface NearbyCourtsResponse {
  mode: TravelMode;
  origin: RoutePoint;
  data: NearbyCourt[];
  considered: number;
  unreachable: number;
}

export interface OsmStatus {
  ready: boolean;
  nodes: number;
  segments: number;
  places: number;
  bbox: { south: number; west: number; north: number; east: number } | null;
  files: { file: string; importedAt: string }[];
  pendingFiles: string[];
  folderFiles: string[];
}

export interface OsmSnapResponse {
  covered: boolean;
  snap?: { lat: number; lng: number; distanceM: number; streetName: string };
}

export interface OsmCandidate {
  osmType: string;
  osmId: number;
  name: string | null;
  sportType: string | null;
  lat: number;
  lng: number;
  listed: boolean;
}
