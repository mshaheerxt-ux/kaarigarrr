// Client-side only database management using localStorage
// This file should only be imported in client components ('use client')

export interface User {
  id: string;
  phone: string;
  password: string;
  created_at: string;
}

export interface Worker {
  id: string;
  phone: string;
  password: string;
  name: string;
  photo_url: string;
  service_type: string;
  lat: number;
  lng: number;
  available: boolean;
  created_at: string;
  ratings: WorkerRating[];
  average_rating: number;
}

export interface WorkerRating {
  user_id: string;
  rating: number;
  created_at: string;
}

export interface Event {
  id: string;
  type: 'call_click' | 'ad_click' | 'type_open' | 'worker_rated';
  user_id?: string;
  worker_id?: string;
  meta?: Record<string, unknown>;
  created_at: string;
}

export interface DatabaseState {
  users: User[];
  workers: Worker[];
  events: Event[];
}

class ClientDatabase {
  private storageKey = 'kaarigari_db';

  private getState(): DatabaseState {
    if (typeof window === 'undefined') {
      return { users: [], workers: [], events: [] };
    }
    
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) {
        const initialState: DatabaseState = { users: [], workers: [], events: [] };
        localStorage.setItem(this.storageKey, JSON.stringify(initialState));
        return initialState;
      }
      return JSON.parse(stored) as DatabaseState;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return { users: [], workers: [], events: [] };
    }
  }

  private setState(state: DatabaseState): void {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(state));
      // Dispatch a custom event to notify other components of database changes
      window.dispatchEvent(new CustomEvent('kaarigari_db_update', { detail: state }));
    } catch (error) {
      console.error('Error writing to localStorage:', error);
    }
  }

  // Users
  createUser(phone: string, password: string): User {
    const state = this.getState();
    const cleanPhone = phone.replace(/\s/g, '');
    
    // Check if user already exists
    const existing = state.users.find(u => u.phone === cleanPhone);
    if (existing) {
      throw new Error('User with this phone number already exists');
    }

    const user: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      phone: cleanPhone,
      password,
      created_at: new Date().toISOString()
    };
    
    state.users.push(user);
    this.setState(state);
    return user;
  }

  findUserByPhone(phone: string): User | undefined {
    const state = this.getState();
    const cleanPhone = phone.replace(/\s/g, '');
    return state.users.find(u => u.phone === cleanPhone);
  }

  getAllUsers(): User[] {
    return this.getState().users;
  }

  deleteUser(id: string): void {
    const state = this.getState();
    state.users = state.users.filter(u => u.id !== id);
    this.setState(state);
  }

  // Workers
  createWorker(data: Omit<Worker, 'id' | 'created_at' | 'ratings' | 'average_rating'>): Worker {
    const state = this.getState();
    const cleanPhone = data.phone.replace(/\s/g, '');
    
    // Check if worker already exists
    const existing = state.workers.find(w => w.phone === cleanPhone);
    if (existing) {
      throw new Error('Worker with this phone number already exists');
    }

    // Ensure lat/lng are stored as numbers and are valid
    const lat = typeof data.lat === 'number' ? data.lat : parseFloat(String(data.lat));
    const lng = typeof data.lng === 'number' ? data.lng : parseFloat(String(data.lng));

    // Validate coordinates
    if (isNaN(lat) || isNaN(lng)) {
      throw new Error('Invalid coordinates: lat and lng must be valid numbers');
    }
    if (lat < -90 || lat > 90) {
      throw new Error('Invalid latitude: must be between -90 and 90');
    }
    if (lng < -180 || lng > 180) {
      throw new Error('Invalid longitude: must be between -180 and 180');
    }

    const worker: Worker = {
      ...data,
      phone: cleanPhone,
      lat,
      lng,
      id: `worker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString(),
      ratings: [],
      average_rating: 0
    };
    
    state.workers.push(worker);
    this.setState(state);
    
    console.log('Worker created:', {
      name: worker.name,
      serviceType: worker.service_type,
      lat: worker.lat,
      lng: worker.lng,
      latType: typeof worker.lat,
      lngType: typeof worker.lng
    });
    
    return worker;
  }

  findWorkerByPhone(phone: string): Worker | undefined {
    const state = this.getState();
    const cleanPhone = phone.replace(/\s/g, '');
    return state.workers.find(w => w.phone === cleanPhone);
  }

  findWorkerById(id: string): Worker | undefined {
    const state = this.getState();
    return state.workers.find(w => w.id === id);
  }

  getWorkersByType(serviceType: string): Worker[] {
    const state = this.getState();
    console.log('=== Database Query ===');
    console.log('Searching for service type:', serviceType);
    console.log('Total workers in database:', state.workers.length);
    console.log('All workers:', state.workers.map(w => ({
      name: w.name,
      service_type: w.service_type,
      available: w.available,
      lat: w.lat,
      lng: w.lng,
      latType: typeof w.lat,
      lngType: typeof w.lng
    })));
    
    // Case-insensitive matching
    const filtered = state.workers.filter(w => 
      w.service_type.toLowerCase() === serviceType.toLowerCase()
    );
    
    console.log('Filtered workers found:', filtered.length);
    console.log('Filtered workers:', filtered.map(w => ({
      name: w.name,
      service_type: w.service_type,
      available: w.available,
      lat: w.lat,
      lng: w.lng
    })));
    
    return filtered;
  }

  getAllWorkers(): Worker[] {
    return this.getState().workers;
  }

  updateWorker(id: string, updates: Partial<Worker>): Worker | null {
    const state = this.getState();
    const index = state.workers.findIndex(w => w.id === id);
    if (index === -1) return null;
    
    // Ensure lat/lng are numbers if they're being updated
    const processedUpdates = { ...updates };
    if ('lat' in processedUpdates && processedUpdates.lat !== undefined) {
      processedUpdates.lat = typeof processedUpdates.lat === 'number' 
        ? processedUpdates.lat 
        : parseFloat(String(processedUpdates.lat));
    }
    if ('lng' in processedUpdates && processedUpdates.lng !== undefined) {
      processedUpdates.lng = typeof processedUpdates.lng === 'number' 
        ? processedUpdates.lng 
        : parseFloat(String(processedUpdates.lng));
    }
    
    state.workers[index] = { ...state.workers[index], ...processedUpdates };
    this.setState(state);
    
    console.log('Worker updated:', {
      id,
      updates: processedUpdates,
      latType: processedUpdates.lat ? typeof processedUpdates.lat : 'not updated',
      lngType: processedUpdates.lng ? typeof processedUpdates.lng : 'not updated'
    });
    
    return state.workers[index];
  }

  updateWorkerAvailability(id: string, available: boolean): void {
    const state = this.getState();
    const worker = state.workers.find(w => w.id === id);
    if (worker) {
      worker.available = available;
      this.setState(state);
    }
  }

  addWorkerRating(workerId: string, userId: string, rating: number): void {
    const state = this.getState();
    const worker = state.workers.find(w => w.id === workerId);
    if (worker) {
      // Check if user already rated this worker
      const existingRatingIndex = worker.ratings.findIndex(r => r.user_id === userId);
      const newRating: WorkerRating = {
        user_id: userId,
        rating,
        created_at: new Date().toISOString()
      };

      if (existingRatingIndex !== -1) {
        // Update existing rating
        worker.ratings[existingRatingIndex] = newRating;
      } else {
        // Add new rating
        worker.ratings.push(newRating);
      }

      // Calculate average rating
      const totalRating = worker.ratings.reduce((sum, r) => sum + r.rating, 0);
      worker.average_rating = totalRating / worker.ratings.length;

      this.setState(state);
    }
  }

  deleteWorker(id: string): void {
    const state = this.getState();
    state.workers = state.workers.filter(w => w.id !== id);
    this.setState(state);
  }

  // Events
  logEvent(event: Omit<Event, 'id' | 'created_at'>): Event {
    const state = this.getState();
    const newEvent: Event = {
      ...event,
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString()
    };
    state.events.push(newEvent);
    this.setState(state);
    return newEvent;
  }

  getEvents(): Event[] {
    return this.getState().events;
  }

  getEventsByType(type: Event['type']): Event[] {
    return this.getState().events.filter(e => e.type === type);
  }
}

export const clientDb = new ClientDatabase();
