'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MapPicker } from '@/components/MapPicker';
import { LogOut, MapPin, Camera, Star } from 'lucide-react';
import { clientDb } from '@/lib/database-client';
import type { Worker } from '@/lib/database-client';
import type { Coordinates } from '@/lib/geolocation';

interface WorkerDashboardProps {
  worker: Worker;
  onLogout: () => void;
  onUpdate: (updates: Partial<Worker>) => void;
}

const workerTypes = [
  'plumber',
  'electrician',
  'carpenter',
  'painter',
  'mason',
  'tiler'
];

export function WorkerDashboard({ worker, onLogout, onUpdate }: WorkerDashboardProps) {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [name, setName] = useState<string>(worker.name);
  const [serviceType, setServiceType] = useState<string>(worker.service_type);
  const [photo, setPhoto] = useState<string>(worker.photo_url);
  const [location, setLocation] = useState<Coordinates>({ lat: worker.lat, lng: worker.lng });
  const [showMap, setShowMap] = useState<boolean>(false);
  const [available, setAvailable] = useState<boolean>(worker.available);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.match(/image\/(png|jpeg|jpg)/)) {
        alert('Only PNG and JPEG images are accepted');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    const updates: Partial<Worker> = {
      name,
      service_type: serviceType,
      photo_url: photo,
      lat: location.lat,
      lng: location.lng
    };

    const updatedWorker = clientDb.updateWorker(worker.id, updates);
    if (updatedWorker) {
      onUpdate(updates);
      setIsEditing(false);
    }
  };

  const handleAvailabilityToggle = async (checked: boolean) => {
    setAvailable(checked);
    clientDb.updateWorkerAvailability(worker.id, checked);
    onUpdate({ available: checked });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-100">
      {/* Header */}
      <div className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Worker Dashboard</h1>
            <p className="text-sm text-gray-600">Manage your profile and availability</p>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Availability Card */}
        <Card className="border-2 border-sky-200">
          <CardHeader className="bg-sky-50">
            <CardTitle className="text-lg">Availability Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-800">
                  {available ? 'You are currently available' : 'You are currently unavailable'}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Toggle to change your availability status
                </p>
              </div>
              <Switch
                checked={available}
                onCheckedChange={handleAvailabilityToggle}
                className="data-[state=checked]:bg-green-600"
              />
            </div>
          </CardContent>
        </Card>

        {/* Profile Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Profile Information</CardTitle>
              {!isEditing && (
                <Button
                  onClick={() => setIsEditing(true)}
                  variant="outline"
                  size="sm"
                >
                  Edit Profile
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing ? (
              <>
                <div className="flex items-center gap-4">
                  {photo ? (
                    <img
                      src={photo}
                      alt={name}
                      className="w-20 h-20 rounded-full object-cover border-2 border-sky-200"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-sky-100 flex items-center justify-center border-2 border-sky-200">
                      <span className="text-2xl font-bold text-sky-600">
                        {name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800">{name}</h3>
                    <p className="text-gray-600 capitalize">{serviceType}</p>
                    <p className="text-sm text-gray-500">{worker.phone}</p>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-start gap-2 text-gray-700">
                    <MapPin className="w-5 h-5 text-sky-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Location</p>
                      <p className="text-sm text-gray-600">
                        {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Ratings Display */}
                {worker.ratings && worker.ratings.length > 0 && (
                  <div className="pt-4 border-t">
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                      <span className="font-medium text-gray-800">
                        {worker.average_rating.toFixed(1)} Average Rating
                      </span>
                      <span className="text-sm text-gray-600">
                        ({worker.ratings.length} {worker.ratings.length === 1 ? 'rating' : 'ratings'})
                      </span>
                    </div>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= Math.round(worker.average_rating)
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'fill-gray-200 text-gray-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Full Name</Label>
                  <Input
                    id="edit-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-type">Service Type</Label>
                  <Select value={serviceType} onValueChange={setServiceType}>
                    <SelectTrigger id="edit-type">
                      <SelectValue />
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

                <div className="space-y-2">
                  <Label>Photo</Label>
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="edit-photo"
                      className="flex items-center gap-2 px-4 py-2 bg-sky-50 hover:bg-sky-100 rounded-lg cursor-pointer border border-sky-200"
                    >
                      <Camera className="w-4 h-4 text-sky-600" />
                      <span className="text-sm text-sky-700">
                        {photo ? 'Change Photo' : 'Upload Photo'}
                      </span>
                    </label>
                    <input
                      id="edit-photo"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    {photo && (
                      <img
                        src={photo}
                        alt="Preview"
                        className="w-16 h-16 rounded-full object-cover border-2 border-sky-300"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Location</Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowMap(true)}
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </Button>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={handleSave}
                    className="flex-1 bg-sky-600 hover:bg-sky-700"
                  >
                    Save Changes
                  </Button>
                  <Button
                    onClick={() => {
                      setIsEditing(false);
                      setName(worker.name);
                      setServiceType(worker.service_type);
                      setPhoto(worker.photo_url);
                      setLocation({ lat: worker.lat, lng: worker.lng });
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {showMap && (
        <MapPicker
          initialPosition={location}
          onLocationSelect={(coords) => setLocation(coords)}
          onClose={() => setShowMap(false)}
        />
      )}
    </div>
  );
}
