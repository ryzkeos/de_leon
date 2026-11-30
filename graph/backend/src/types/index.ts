export type SportType =
  | 'tennis'
  | 'basketball'
  | 'football'
  | 'volleyball'
  | 'badminton'
  | 'padel'
  | 'pickleball'
  | 'futsal'
  | 'squash'
  | 'table_tennis'
  | 'handball'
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
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'completed';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'refunded'
  | 'failed';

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
  open: string;
  close: string;
  isClosed: boolean;
}

export interface Court {
  id: string;
  name: string;
  description?: string;
  sportType: SportType;
  courtType: CourtType;
  surface: CourtSurface;
  address: {
    street: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
  amenities: Amenity[];
  images: string[];
  hourlyRate: number;
  currency: string;
  openingHours: OpeningHours;
  contactPhone?: string;
  contactEmail?: string;
  website?: string;
  ownerId: string;
  isVerified: boolean;
  averageRating?: number;
  reviewCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourtImage {
  id: string;
  courtId: string;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Booking {
  id: string;
  courtId: string;
  userId: string;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  currency: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  paymentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  courtId: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  courtId: string;
  createdAt: string;
}

export interface Sport {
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
  playersPerTeam: number;
  popularCountries: string[];
  olympicSince?: number;
  governingBody: string;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  phone?: string;
  dateOfBirth?: string;
  role: UserRole;
  preferredSports: SportType[];
  createdAt: string;
  updatedAt: string;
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