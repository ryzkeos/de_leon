import type { PaginatedResponse, Court, User, TravelMode, RoadRoute, NearbyCourtsResponse, OsmStatus, OsmSnapResponse, OsmCandidate } from '../types';

const API_BASE = '/api';

class ApiErrorClass extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
    public status: number = 400
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseError(res: Response): Promise<{ code: string; message: string; details?: Record<string, unknown> }> {
  const body = await res.json().catch(() => null) as any;
  // The server may answer with a flat body or the documented nested envelope.
  const source = body?.error ?? body;
  return {
    code: source?.code || 'REQUEST_FAILED',
    message: source?.message || 'Request Failed.',
    details: source?.details,
  };
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const { body, headers, ...rest } = options;

  const hasBody = body !== undefined && body !== null;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const res = await fetch(url, {
    ...rest,
    body,
    headers: {
      ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    credentials: 'include',
  });

  if (!res.ok) {
    const { code, message, details } = await parseError(res);
    throw new ApiErrorClass(code, message, details, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

async function requestMultipart<T>(endpoint: string, formData: FormData, method = 'POST'): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    body: formData,
    credentials: 'include',
  });

  if (!res.ok) {
    const { code, message, details } = await parseError(res);
    throw new ApiErrorClass(code, message, details, res.status);
  }

  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

/** The backend returns the raw database row for some auth routes. */
function normalizeUser(raw: any): User {
  if (!raw) return raw;
  const preferredSports = Array.isArray(raw.preferredSports)
    ? raw.preferredSports
    : typeof raw.preferredSports === 'string'
      ? safeParseArray(raw.preferredSports)
      : typeof raw.preferred_sports === 'string'
        ? safeParseArray(raw.preferred_sports)
        : Array.isArray(raw.preferred_sports)
          ? raw.preferred_sports
          : [];

  return {
    ...raw,
    avatarUrl: raw.avatarUrl ?? raw.avatar ?? undefined,
    preferredSports,
  };
}

function safeParseArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const api = {
  // Auth
  auth: {
    me: () => request<{ user: User }>('/auth/me').then(r => ({ ...r, user: normalizeUser(r.user) })),
    login: (email: string, password: string) =>
      request<{ user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }).then(r => ({ ...r, user: normalizeUser(r.user) })),
    register: (data: any) =>
      request<{ user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }).then(r => ({ ...r, user: normalizeUser(r.user) })),
    logout: () => request<void>('/auth/logout', { method: 'POST' }),
  },

  // Users
  users: {
    me: () => request<{ user: User }>('/auth/me').then(r => ({ ...r, user: normalizeUser(r.user) })),
    update: (data: any) =>
      request<{ user: User }>('/auth/users/me', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }).then(r => ({ ...r, user: normalizeUser(r.user) })),
    uploadAvatar: (file: File) => {
      const formData = new FormData();
      formData.append('avatar', file);
      return requestMultipart<{ user?: User; avatarUrl?: string }>('/auth/users/me/avatar', formData)
        .then(r => ({ ...r, user: r.user ? normalizeUser(r.user) : undefined }));
    },
    deleteAvatar: () => request<{ user?: User }>('/auth/users/me/avatar', { method: 'DELETE' })
      .then(r => ({ ...r, user: r.user ? normalizeUser(r.user) : undefined })),
  },

  // Courts
  courts: {
    list: (params: Record<string, any> = {}) => {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach(v => searchParams.append(key, v));
          } else {
            searchParams.set(key, String(value));
          }
        }
      });
      return request<PaginatedResponse<Court>>(`/courts?${searchParams.toString()}`);
    },
    get: (id: string) => request<Court>(`/courts/${id}`),
    create: (data: any, files: File[] = []) => {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('description', data.description);
      formData.append('sportType', data.sportType);
      formData.append('courtType', data.courtType);
      formData.append('surface', data.surface);
      formData.append('address', JSON.stringify(data.address));
      formData.append('coordinates', JSON.stringify(data.coordinates));
      formData.append('amenities', JSON.stringify(data.amenities));
      formData.append('hourlyRate', String(data.hourlyRate));
      formData.append('currency', data.currency);
      formData.append('openingHours', JSON.stringify(data.openingHours));
      formData.append('contactPhone', data.contactPhone || '');
      formData.append('contactEmail', data.contactEmail || '');
      formData.append('website', data.website || '');
      files.forEach(file => formData.append('images', file));
      return requestMultipart<any>('/courts', formData, 'POST');
    },
    update: (id: string, data: any, files: File[] = [], imagesToDelete: string[] = []) => {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('description', data.description);
      formData.append('sportType', data.sportType);
      formData.append('courtType', data.courtType);
      formData.append('surface', data.surface);
      formData.append('address', JSON.stringify(data.address));
      formData.append('coordinates', JSON.stringify(data.coordinates));
      formData.append('amenities', JSON.stringify(data.amenities));
      formData.append('hourlyRate', String(data.hourlyRate));
      formData.append('currency', data.currency);
      formData.append('openingHours', JSON.stringify(data.openingHours));
      formData.append('contactPhone', data.contactPhone || '');
      formData.append('contactEmail', data.contactEmail || '');
      formData.append('website', data.website || '');
      formData.append('imagesToDelete', JSON.stringify(imagesToDelete));
      files.forEach(file => formData.append('images', file));
      return requestMultipart<any>(`/courts/${id}`, formData, 'PATCH');
    },
    delete: (id: string) => request<void>(`/courts/${id}`, { method: 'DELETE' }),
    getAvailability: (id: string, date: string) =>
      request<any[]>(`/courts/${id}/availability?date=${encodeURIComponent(date)}`),
    uploadImages: (id: string, files: File[]) => {
      const formData = new FormData();
      files.forEach(f => formData.append('images', f));
      return requestMultipart<any>(`/courts/${id}/images`, formData);
    },
    getMyCourts: () => request<PaginatedResponse<Court>>('/courts/my-courts').then(r => r.data),
  },

  // Bookings
  bookings: {
    list: (params: Record<string, any> = {}) => {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach(v => searchParams.append(key, v));
          } else {
            searchParams.set(key, String(value));
          }
        }
      });
      return request<PaginatedResponse<any>>(`/bookings?${searchParams.toString()}`);
    },
    get: (id: string) => request<any>(`/bookings/${id}`),
    create: (data: any) =>
      request<any>('/bookings', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    cancel: (id: string) => request<any>(`/bookings/${id}/cancel`, { method: 'POST' }),
    confirm: (id: string) => request<any>(`/bookings/${id}/confirm`, { method: 'POST' }),
    complete: (id: string) => request<any>(`/bookings/${id}/complete`, { method: 'POST' }),
  },

  // Reviews
  reviews: {
    list: (courtId: string, params: Record<string, any> = {}) => {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.set(key, String(value));
        }
      });
      return request<PaginatedResponse<any>>(`/reviews/court/${courtId}?${searchParams.toString()}`);
    },
    create: (courtId: string, data: any) =>
      request<any>('/reviews', {
        method: 'POST',
        body: JSON.stringify({ courtId, ...data }),
      }),
    update: (reviewId: string, data: any) =>
      request<any>(`/reviews/${reviewId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (reviewId: string) => request<void>(`/reviews/${reviewId}`, { method: 'DELETE' }),
  },

  // Sports
  sports: {
    list: () => request<any[]>('/sports'),
    get: (type: string) => request<any>(`/sports/${type}`),
  },

  // Search
  search: {
    courts: (query: string, params: Record<string, any> = {}) => {
      const searchParams = new URLSearchParams();
      if (query) searchParams.set('q', query);
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach(v => searchParams.append(key, v));
          } else {
            searchParams.set(key, String(value));
          }
        }
      });
      return request<PaginatedResponse<Court>>(`/search/courts?${searchParams.toString()}`);
    },
    nearby: (lat: number, lng: number, radius = 10) =>
      request<any[]>(`/search/nearby?lat=${lat}&lng=${lng}&radius=${radius}`),
  },

  // Favorites
  favorites: {
    // The endpoint returns favorite rows. Map them onto the court shape the
    // UI renders so links and ids stay consistent with the court detail route.
    list: () =>
      request<PaginatedResponse<any>>('/favorites').then(r => ({
        ...r,
        data: (r.data || []).map((row: any) => ({
          ...row,
          id: row.courtId ?? row.id,
          name: row.courtName ?? row.name,
        })),
      })),
    add: (courtId: string) =>
      request<any>('/favorites', {
        method: 'POST',
        body: JSON.stringify({ courtId }),
      }),
    remove: (courtId: string) =>
      request<void>(`/favorites/${courtId}`, { method: 'DELETE' }),
    check: (courtId: string) =>
      request<{ isFavorite: boolean }>(`/favorites/${courtId}/check`),
  },
  // Map data and routing (OpenStreetMap)
  osm: {
    status: () => request<OsmStatus>('/osm/status'),
    snap: (lat: number, lng: number, mode: TravelMode = 'walk') =>
      request<OsmSnapResponse>(`/osm/snap?lat=${lat}&lng=${lng}&mode=${mode}`),
    route: (params: { fromLat: number; fromLng: number; courtId?: string; toLat?: number; toLng?: number; mode: TravelMode }) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.set(key, String(value));
      });
      return request<RoadRoute>(`/osm/route?${query.toString()}`);
    },
    nearbyCourts: (params: { lat: number; lng: number; mode: TravelMode; sportType?: string; limit?: number }) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') query.set(key, String(value));
      });
      return request<NearbyCourtsResponse>(`/osm/nearby-courts?${query.toString()}`);
    },
    candidates: () => request<{ data: OsmCandidate[] }>('/osm/candidates'),
  },
};

export { ApiErrorClass as ApiError };
