'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RatingStars } from '@/components/RatingStars';
import { ArrowLeft, Phone, MapPin, Loader2, Star } from 'lucide-react';
import { calculateDistance, getCurrentLocation, formatDistance } from '@/lib/geolocation';
import { clientDb } from '@/lib/database-client';
import type { Worker, User } from '@/lib/database-client';
import type { Coordinates } from '@/lib/geolocation';

interface WorkerWithDistance extends Worker {
  distance: number;
}

interface WorkerResultsProps {
  serviceType: string;
  user: User;
  onBack: () => void;
}



export function WorkerResults({ serviceType, user, onBack }: WorkerResultsProps) {
  const [workers, setWorkers] = useState<WorkerWithDistance[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);

  useEffect(() => {
    loadWorkers();
  }, [serviceType]);

  const loadWorkers = async () => {
    try {
      setLoading(true);
      setError('');

      console.log('\n\n========== WORKER SEARCH STARTED ==========');
      console.log('Service Type Requested:', serviceType);
      console.log('User ID:', user.id);

      // Log type open event
      clientDb.logEvent({
        type: 'type_open',
        user_id: user.id,
        meta: { serviceType: serviceType }
      });

      // Get user's current location
      console.log('Getting user location...');
      let location: Coordinates;
      try {
        location = await getCurrentLocation();
        console.log('✅ User location obtained:', location);
        console.log('Location type check:', {
          lat: location.lat,
          lng: location.lng,
          latType: typeof location.lat,
          lngType: typeof location.lng
        });
        setUserLocation(location);
      } catch (locationError) {
        console.error('❌ Failed to get user location:', locationError);
        setError('Unable to get your location. Please enable location services.');
        setLoading(false);
        return;
      }

      // Get ALL workers first to debug
      const allWorkersInDb = clientDb.getAllWorkers();
      console.log('\n========== DATABASE CONTENTS ==========');
      console.log('📊 Total workers in entire database:', allWorkersInDb.length);
      
      if (allWorkersInDb.length === 0) {
        console.error('❌ DATABASE IS EMPTY! No workers registered yet.');
        console.log('👉 Solution: Register at least one worker first');
      } else {
        console.log('\n📋 All workers in database:');
        allWorkersInDb.forEach((w, index) => {
          console.log(`${index + 1}. ${w.name} - Service: "${w.service_type}" - Available: ${w.available} - Lat: ${w.lat}, Lng: ${w.lng}`);
        });
      }
      
      // Fetch workers of this type from client database
      console.log('\n--- Fetching workers matching service type ---');
      console.log(`🔍 Searching for: "${serviceType}" (lowercase: "${serviceType.toLowerCase()}")`);
      const allWorkers = clientDb.getWorkersByType(serviceType);
      console.log(`✅ Workers matching "${serviceType}":`, allWorkers.length);

      if (allWorkers.length === 0) {
        console.warn('⚠️ NO WORKERS FOUND FOR THIS SERVICE TYPE');
        console.log('\n🔎 Possible reasons:');
        console.log('1. ❌ No workers registered in the database');
        console.log('2. ❌ Service type spelling mismatch (check exact spelling)');
        console.log('3. ❌ Service type case mismatch (should be case-insensitive now)');
        console.log('\n📝 Service types in database:');
        const uniqueTypes = [...new Set(allWorkersInDb.map(w => w.service_type))];
        uniqueTypes.forEach(type => console.log(`   - "${type}"`));
      }

      // Calculate distances and filter by availability and 30km radius
      console.log('\n--- Calculating distances and filtering ---');
      const workersWithDistance: WorkerWithDistance[] = allWorkers
        .map((worker: Worker) => {
          // Ensure lat/lng are numbers (parse if they're strings from localStorage)
          const workerLat = typeof worker.lat === 'number' ? worker.lat : parseFloat(String(worker.lat));
          const workerLng = typeof worker.lng === 'number' ? worker.lng : parseFloat(String(worker.lng));
          
          const distance = calculateDistance(location, { lat: workerLat, lng: workerLng });
          
          console.log(`\n📍 Worker: ${worker.name} (${worker.service_type})`, {
            id: worker.id,
            lat: workerLat,
            lng: workerLng,
            distance: distance.toFixed(2) + 'km',
            available: worker.available,
            withinRange: distance <= 30
          });
          
          return {
            ...worker,
            lat: workerLat,
            lng: workerLng,
            distance
          };
        })
        .filter((worker: WorkerWithDistance) => {
          const isAvailable = worker.available === true;
          const withinRange = worker.distance <= 30;
          
          if (!isAvailable) {
            console.log(`❌ Worker ${worker.name} filtered out: Not available`);
          } else if (!withinRange) {
            console.log(`❌ Worker ${worker.name} filtered out: ${worker.distance.toFixed(2)}km away (>30km)`);
          } else {
            console.log(`✅ Worker ${worker.name} included: ${worker.distance.toFixed(2)}km away`);
          }
          
          return isAvailable && withinRange;
        })
        .sort((a: WorkerWithDistance, b: WorkerWithDistance) => a.distance - b.distance);
      
      // Count workers at each filter stage
      const availableCount = allWorkers.filter(w => w.available).length;
      const withinRangeCount = allWorkers.filter(w => {
        const workerLat = typeof w.lat === 'number' ? w.lat : parseFloat(String(w.lat));
        const workerLng = typeof w.lng === 'number' ? w.lng : parseFloat(String(w.lng));
        const distance = calculateDistance(location, { lat: workerLat, lng: workerLng });
        return distance <= 30;
      }).length;
      
      console.log('\n========== SEARCH SUMMARY ==========');
      console.log(`📊 Total in database: ${allWorkersInDb.length}`);
      console.log(`🔍 Matching "${serviceType}": ${allWorkers.length}`);
      console.log(`✅ Available: ${availableCount}`);
      console.log(`📍 Within 30km: ${withinRangeCount}`);
      console.log(`✨ Final result: ${workersWithDistance.length}`);
      console.log(`📍 User location: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`);
      console.log('========================================\n');

      setWorkers(workersWithDistance);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workers');
      setLoading(false);
    }
  };

  const handleCall = async (worker: WorkerWithDistance) => {
    // Log call click event with distance
    clientDb.logEvent({
      type: 'call_click',
      user_id: user.id,
      worker_id: worker.id,
      meta: { 
        serviceType: serviceType,
        distance: worker.distance
      }
    });

    // Make the call
    window.location.href = `tel:${worker.phone}`;
  };

  const handleRate = async (worker: WorkerWithDistance, rating: number) => {
    try {
      clientDb.addWorkerRating(worker.id, user.id, rating);
      
      // Log rating event
      clientDb.logEvent({
        type: 'worker_rated',
        user_id: user.id,
        worker_id: worker.id,
        meta: { rating }
      });

      // Get updated worker data
      const updatedWorker = clientDb.findWorkerById(worker.id);
      if (updatedWorker) {
        // Update the worker in the list
        setWorkers(prevWorkers =>
          prevWorkers.map(w =>
            w.id === worker.id
              ? { ...w, ratings: updatedWorker.ratings, average_rating: updatedWorker.average_rating }
              : w
          )
        );
      }
    } catch (error) {
      console.error('Failed to rate worker:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-sky-600 mx-auto mb-4" />
          <p className="text-gray-600">Finding workers near you...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-100">
      {/* Header */}
      <div className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Button
            onClick={onBack}
            variant="ghost"
            className="mb-2 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <h1 className="text-2xl font-bold text-gray-800 capitalize">
            {serviceType}s Near You
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            {workers.length} available {workers.length === 1 ? 'worker' : 'workers'} found within 30km
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <Card className="bg-red-50 border-red-200 mb-4">
            <CardContent className="pt-6">
              <p className="text-red-600 text-center">{error}</p>
            </CardContent>
          </Card>
        )}

        {workers.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center py-12">
              <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                No Workers Found
              </h3>
              <p className="text-gray-600">
                There are no available {serviceType}s within 30km of your location.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {workers.map((worker) => (
              <Card key={worker.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    {/* Worker Photo */}
                    <div className="flex-shrink-0">
                      {worker.photo_url ? (
                        <img
                          src={worker.photo_url}
                          alt={worker.name}
                          className="w-20 h-20 rounded-full object-cover border-2 border-sky-200"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-sky-100 flex items-center justify-center border-2 border-sky-200">
                          <span className="text-2xl font-bold text-sky-600">
                            {worker.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Worker Info */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">
                            {worker.name}
                          </h3>
                          <p className="text-sm text-gray-600 capitalize">
                            {worker.service_type}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            worker.available
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {worker.available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>

                      {/* Distance */}
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                        <MapPin className="w-4 h-4" />
                        <span>{formatDistance(worker.distance)} away</span>
                      </div>

                      {/* Rating */}
                      <div className="mb-3">
                        <p className="text-xs text-gray-600 mb-1">
                          {worker.ratings.length > 0 ? 'Rate this worker:' : 'Be the first to rate:'}
                        </p>
                        <RatingStars
                          rating={worker.ratings.find(r => r.user_id === user.id)?.rating || 0}
                          onRate={(rating) => handleRate(worker, rating)}
                          size="md"
                        />
                        {worker.average_rating > 0 && (
                          <p className="text-xs text-gray-500 mt-1">
                            Average: {worker.average_rating.toFixed(1)} ({worker.ratings.length} {worker.ratings.length === 1 ? 'rating' : 'ratings'})
                          </p>
                        )}
                      </div>

                      {/* Call Button */}
                      <Button
                        onClick={() => handleCall(worker)}
                        className="w-full bg-green-600 hover:bg-green-700 flex items-center justify-center gap-2"
                        disabled={!worker.available}
                      >
                        <Phone className="w-4 h-4" />
                        Call Now
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
