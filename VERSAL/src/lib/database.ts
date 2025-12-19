// Database management using localStorage (easily migrated to real DB later)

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

class Database {
  private getState(): DatabaseState {
    if (typeof window === 'undefined') {
      return { users: [], workers: [], events: [] };
    }
    const stored = localStorage.getItem('kaarigari_db');
    if (!stored) {
      const initialState: DatabaseState = { users: [], workers: [], events: [] };
      localStorage.setItem('kaarigari_db', JSON.stringify(initialState));
      return initialState;
    }
    return JSON.parse(stored) as DatabaseState;
  }

  private setState(state: DatabaseState): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('kaarigari_db', JSON.stringify(state));
    }
  }

  // Users
  createUser(phone: string, password: string): User {
    const state = this.getState();
    const user: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      phone: phone.replace(/\s/g, ''),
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
    const worker: Worker = {
      ...data,
      phone: data.phone.replace(/\s/g, ''),
      id: `worker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created_at: new Date().toISOString(),
      ratings: [],
      average_rating: 0
    };
    state.workers.push(worker);
    this.setState(state);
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
    return state.workers.filter(w => w.service_type === serviceType);
  }

  getAllWorkers(): Worker[] {
    return this.getState().workers;
  }

  updateWorker(id: string, updates: Partial<Worker>): Worker | null {
    const state = this.getState();
    const index = state.workers.findIndex(w => w.id === id);
    if (index === -1) return null;
    
    state.workers[index] = { ...state.workers[index], ...updates };
    this.setState(state);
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

export const db = new Database();
