'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPicker } from '@/components/MapPicker';
import { User, Wrench, Camera, MapPin } from 'lucide-react';
import type { Coordinates } from '@/lib/geolocation';
import { clientDb } from '@/lib/database-client';
import type { User as UserType, Worker } from '@/lib/database-client';

interface AuthFormProps {
  onAuthSuccess: (user: UserType | Worker, userType: 'user' | 'worker' | 'admin') => void;
}

const workerTypes = [
  'plumber',
  'electrician',
  'carpenter',
  'painter',
  'mason',
  'tiler'
];

export function AuthForm({ onAuthSuccess }: AuthFormProps) {
  const [activeTab, setActiveTab] = useState<'user' | 'worker'>('user');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Common fields
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  // Worker-specific fields
  const [name, setName] = useState<string>('');
  const [serviceType, setServiceType] = useState<string>('');
  const [photo, setPhoto] = useState<string>('');
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [showMap, setShowMap] = useState<boolean>(false);

  // Function to reset all form fields
  const resetForm = () => {
    setPhone('');
    setPassword('');
    setName('');
    setServiceType('');
    setPhoto('');
    setLocation(null);
    setError('');
  };

  const handlePhoneChange = (value: string) => {
    // Remove all spaces from input
    const cleanValue = value.replace(/\s/g, '');
    setPhone(cleanValue);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.match(/image\/(png|jpeg|jpg)/)) {
        setError('Only PNG and JPEG images are accepted');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const cleanPhone = phone.replace(/\s/g, '');

      if (mode === 'login') {
        // Check for admin credentials
        if (activeTab === 'user' && cleanPhone === 'StrayTech' && password === 'MSZMSZ69') {
          setTimeout(() => {
            onAuthSuccess(
              { id: 'admin', phone: 'StrayTech', password: '', created_at: '' },
              'admin'
            );
            setLoading(false);
          }, 500);
          return;
        }

        // Regular login
        if (activeTab === 'user') {
          const user = clientDb.findUserByPhone(cleanPhone);
          if (!user || user.password !== password) {
            setError('Invalid credentials. Please check your phone number and password.');
            setLoading(false);
            return;
          }
          setTimeout(() => {
            onAuthSuccess(user, 'user');
            setLoading(false);
          }, 500);
        } else {
          const worker = clientDb.findWorkerByPhone(cleanPhone);
          if (!worker || worker.password !== password) {
            setError('Invalid credentials. Please check your phone number and password.');
            setLoading(false);
            return;
          }
          setTimeout(() => {
            onAuthSuccess(worker, 'worker');
            setLoading(false);
          }, 500);
        }
      } else {
        // Registration
        if (activeTab === 'user') {
          try {
            const user = clientDb.createUser(cleanPhone, password);
            setTimeout(() => {
              onAuthSuccess(user, 'user');
              setLoading(false);
            }, 500);
          } catch (err) {
            setError((err as Error).message || 'Registration failed');
            setLoading(false);
          }
        } else {
          // Worker registration
          if (!name || !serviceType || !location) {
            setError('Please fill in all fields and select location');
            setLoading(false);
            return;
          }

          try {
            console.log('\n========== WORKER REGISTRATION ==========');
            console.log('Registering worker with data:', {
              phone: cleanPhone,
              name,
              service_type: serviceType,
              lat: location.lat,
              lng: location.lng,
              latType: typeof location.lat,
              lngType: typeof location.lng,
              available: true
            });
            
            const worker = clientDb.createWorker({
              phone: cleanPhone,
              password,
              name,
              photo_url: photo || '',
              service_type: serviceType,
              lat: location.lat,
              lng: location.lng,
              available: true
            });
            
            console.log('✅ Worker registered successfully!');
            console.log('Worker ID:', worker.id);
            console.log('Stored service type:', worker.service_type);
            console.log('Stored location:', { lat: worker.lat, lng: worker.lng });
            console.log('Available:', worker.available);
            console.log('=========================================\n');
            
            setTimeout(() => {
              onAuthSuccess(worker, 'worker');
              setLoading(false);
            }, 500);
          } catch (err) {
            setError((err as Error).message || 'Registration failed');
            setLoading(false);
          }
        }
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50 to-blue-100 flex items-center justify-center p-2 sm:p-4 relative overflow-hidden">
      {/* Animated Sky Blue Orbs Background - smaller on mobile */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-5 sm:top-10 left-5 sm:left-10 w-48 sm:w-96 h-48 sm:h-96 bg-sky-400 rounded-full opacity-20 blur-3xl animate-pulse" />
        <div className="absolute bottom-5 sm:bottom-10 right-5 sm:right-10 w-48 sm:w-96 h-48 sm:h-96 bg-blue-500 rounded-full opacity-20 blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/3 w-36 sm:w-72 h-36 sm:h-72 bg-cyan-400 rounded-full opacity-15 blur-3xl animate-pulse delay-500" />
      </div>

      {/* Floating Particles - fewer on mobile */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-sky-400 rounded-full animate-float hidden sm:block"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${5 + Math.random() * 10}s`,
              opacity: 0.3
            }}
          />
        ))}
      </div>

      <Card className="w-full max-w-md shadow-[0_0_60px_rgba(14,165,233,0.4)] sm:shadow-[0_0_80px_rgba(14,165,233,0.5),0_0_40px_rgba(56,189,248,0.3)] border-2 sm:border-4 border-sky-200/50 overflow-hidden relative backdrop-blur-sm bg-white/95 animate-glow max-h-[95vh] flex flex-col">
        {/* Glowing border effect - reduced on mobile */}
        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-sky-400 via-blue-500 to-cyan-400 opacity-50 sm:opacity-75 blur-lg sm:blur-xl animate-pulse" />
        
        <div className="relative z-10 flex flex-col overflow-hidden max-h-[95vh]">
          <CardHeader className="bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-white rounded-t-lg py-4 sm:py-8 relative overflow-hidden shadow-[0_5px_30px_rgba(14,165,233,0.5)] sm:shadow-[0_10px_50px_rgba(14,165,233,0.6)] flex-shrink-0">
            {/* Animated waves */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white to-transparent animate-shimmer" />
            </div>
            
            {/* Rotating circles - smaller on mobile */}
            <div className="absolute inset-0 opacity-10 hidden sm:block">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-4 border-white rounded-full animate-spin-slow" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-4 border-white rounded-full animate-spin-reverse" />
            </div>
            
            <div className="relative">
              <div className="flex justify-center mb-3 sm:mb-4">
                <div className="bg-white/30 p-3 sm:p-5 rounded-full backdrop-blur-md shadow-[0_0_30px_rgba(255,255,255,0.7)] sm:shadow-[0_0_40px_rgba(255,255,255,0.8)] animate-bounce-slow border-2 sm:border-4 border-white/50">
                  <Wrench className="w-8 h-8 sm:w-12 sm:h-12 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] animate-pulse" />
                </div>
              </div>
              <CardTitle className="text-3xl sm:text-4xl font-black text-center tracking-tight drop-shadow-[0_0_20px_rgba(255,255,255,0.8)] animate-pulse">
                KAARIGAR
              </CardTitle>
              <CardDescription className="text-sky-50 text-center text-sm sm:text-base mt-1 sm:mt-2 font-bold drop-shadow-lg">
                Find Local Maintenance Workers
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="pt-3 sm:pt-4 pb-4 sm:pb-6 overflow-y-auto flex-1">
          <Tabs value={activeTab} onValueChange={(v) => {
            setActiveTab(v as 'user' | 'worker');
            resetForm();
          }}>
            <TabsList className="grid w-full grid-cols-2 mb-3 sm:mb-4 bg-sky-100 p-1 shadow-[0_0_15px_rgba(14,165,233,0.3)] sm:shadow-[0_0_20px_rgba(14,165,233,0.3)]">
              <TabsTrigger 
                value="user" 
                className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:shadow-[0_0_15px_rgba(14,165,233,0.4)] sm:data-[state=active]:shadow-[0_0_20px_rgba(14,165,233,0.5)] data-[state=active]:text-sky-600 transition-all duration-300"
              >
                <User className="w-3 h-3 sm:w-4 sm:h-4" />
                User
              </TabsTrigger>
              <TabsTrigger 
                value="worker" 
                className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm data-[state=active]:bg-white data-[state=active]:shadow-[0_0_15px_rgba(14,165,233,0.4)] sm:data-[state=active]:shadow-[0_0_20px_rgba(14,165,233,0.5)] data-[state=active]:text-sky-600 transition-all duration-300"
              >
                <Wrench className="w-3 h-3 sm:w-4 sm:h-4" />
                Worker
              </TabsTrigger>
            </TabsList>

            <TabsContent value="user">
              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="user-phone" className="text-xs sm:text-sm">Phone Number</Label>
                  <Input
                    id="user-phone"
                    type="text"
                    placeholder="+92XXXXXXXXXX"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    required
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="user-password" className="text-xs sm:text-sm">Password</Label>
                  <Input
                    id="user-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>

                {error && (
                  <div className="text-xs sm:text-sm text-red-600 bg-red-50 p-2 sm:p-3 rounded">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-sky-600 hover:bg-sky-700 h-9 sm:h-10 text-sm"
                  disabled={loading}
                >
                  {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full h-9 sm:h-10 text-xs sm:text-sm"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    resetForm();
                  }}
                >
                  {mode === 'login' 
                    ? "Don't have an account? Register"
                    : 'Already have an account? Login'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="worker">
              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                {mode === 'register' && (
                  <>
                    <div className="space-y-1 sm:space-y-2">
                      <Label htmlFor="worker-name" className="text-xs sm:text-sm">Full Name</Label>
                      <Input
                        id="worker-name"
                        type="text"
                        placeholder="Enter your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="h-9 sm:h-10 text-sm"
                      />
                    </div>

                    <div className="space-y-1 sm:space-y-2">
                      <Label htmlFor="worker-type" className="text-xs sm:text-sm">Service Type</Label>
                      <Select value={serviceType} onValueChange={setServiceType} required>
                        <SelectTrigger id="worker-type" className="h-9 sm:h-10 text-sm">
                          <SelectValue placeholder="Select a service type" />
                        </SelectTrigger>
                        <SelectContent>
                          {workerTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1 sm:space-y-2">
                      <Label htmlFor="worker-photo" className="text-xs sm:text-sm">Photo (PNG/JPEG)</Label>
                      <div className="flex items-center gap-2 sm:gap-3">
                        <label
                          htmlFor="worker-photo"
                          className="flex items-center gap-1 sm:gap-2 px-3 py-2 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer border border-sky-200 text-xs sm:text-sm"
                        >
                          <Camera className="w-3 h-3 sm:w-4 sm:h-4 text-sky-600" />
                          <span className="text-sky-700">
                            {photo ? 'Change' : 'Upload'}
                          </span>
                        </label>
                        <input
                          id="worker-photo"
                          type="file"
                          accept="image/png,image/jpeg,image/jpg"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                        {photo && (
                          <img
                            src={photo}
                            alt="Preview"
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-sky-300"
                          />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 sm:space-y-2">
                      <Label className="text-xs sm:text-sm">Location</Label>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full justify-start h-9 sm:h-10 text-xs sm:text-sm"
                        onClick={() => setShowMap(true)}
                      >
                        <MapPin className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                        {location
                          ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
                          : 'Select Location on Map'}
                      </Button>
                    </div>
                  </>
                )}

                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="worker-phone" className="text-xs sm:text-sm">Phone Number</Label>
                  <Input
                    id="worker-phone"
                    type="text"
                    placeholder="+92XXXXXXXXXX"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    required
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>

                <div className="space-y-1 sm:space-y-2">
                  <Label htmlFor="worker-password" className="text-xs sm:text-sm">Password</Label>
                  <Input
                    id="worker-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-9 sm:h-10 text-sm"
                  />
                </div>

                {error && (
                  <div className="text-xs sm:text-sm text-red-600 bg-red-50 p-2 sm:p-3 rounded">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-sky-600 hover:bg-sky-700 h-9 sm:h-10 text-sm"
                  disabled={loading}
                >
                  {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full h-9 sm:h-10 text-xs sm:text-sm"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    resetForm();
                  }}
                >
                  {mode === 'login'
                    ? "Don't have an account? Register"
                    : 'Already have an account? Login'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
        </div>
      </Card>

      {showMap && (
        <MapPicker
          initialPosition={location || undefined}
          onLocationSelect={(coords) => setLocation(coords)}
          onClose={() => setShowMap(false)}
        />
      )}
    </div>
  );
}
