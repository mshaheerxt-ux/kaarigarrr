'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { LogOut, Users, Wrench, TrendingUp, Trash2, Star } from 'lucide-react';
import { clientDb } from '@/lib/database-client';
import type { User, Worker } from '@/lib/database-client';

interface AdminDashboardProps {
  onLogout: () => void;
}

interface Metrics {
  basic: {
    totalUsers: number;
    totalWorkers: number;
    totalTypeSelections: number;
    totalCallClicks: number;
    totalAdClicks: number;
    adClicksPic1: number;
    adClicksPic2: number;
    adClicksPic3: number;
  };
  advanced: {
    availabilityRate: string;
    callConversionRate: string;
    avgRatingsPerWorker: string;
    workerRatingCoverage: string;
    userEngagementRatio: string;
    avgDistanceContacted: string;
    mostSearchedWorkerType: string;
    peakActivityHour: string;
    workerUtilizationRate: string;
  };
}

export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const allUsers = clientDb.getAllUsers();
      const allWorkers = clientDb.getAllWorkers();
      const events = clientDb.getEvents();

      // Calculate metrics
      const typeOpenEvents = events.filter(e => e.type === 'type_open');
      const callClickEvents = events.filter(e => e.type === 'call_click');
      const adClickEvents = events.filter(e => e.type === 'ad_click');

      const adPic1 = adClickEvents.filter(e => e.meta?.ad === 'pic1').length;
      const adPic2 = adClickEvents.filter(e => e.meta?.ad === 'pic2').length;
      const adPic3 = adClickEvents.filter(e => e.meta?.ad === 'pic3').length;

      // Advanced metrics
      const availableWorkers = allWorkers.filter(w => w.available).length;
      const availabilityRate = allWorkers.length > 0 ? ((availableWorkers / allWorkers.length) * 100).toFixed(1) : '0.0';

      const callConversionRate = typeOpenEvents.length > 0
        ? ((callClickEvents.length / typeOpenEvents.length) * 100).toFixed(1)
        : '0.0';

      const totalRatings = allWorkers.reduce((sum, w) => sum + w.ratings.length, 0);
      const avgRatingsPerWorker = allWorkers.length > 0
        ? (totalRatings / allWorkers.length).toFixed(1)
        : '0.0';

      const workersWithRatings = allWorkers.filter(w => w.ratings.length > 0).length;
      const workerRatingCoverage = allWorkers.length > 0
        ? ((workersWithRatings / allWorkers.length) * 100).toFixed(1)
        : '0.0';

      const userEngagementRatio = allUsers.length > 0
        ? (typeOpenEvents.length / allUsers.length).toFixed(1)
        : '0.0';

      // Average distance contacted
      const callsWithDistance = callClickEvents.filter(e => e.meta?.distance !== undefined);
      const avgDistanceContacted = callsWithDistance.length > 0
        ? (callsWithDistance.reduce((sum, e) => sum + (Number(e.meta?.distance) || 0), 0) / callsWithDistance.length).toFixed(2)
        : '0.00';

      // Most searched worker type
      const workerTypeCount: Record<string, number> = {};
      typeOpenEvents.forEach(e => {
        const type = e.meta?.serviceType as string;
        if (type) {
          workerTypeCount[type] = (workerTypeCount[type] || 0) + 1;
        }
      });
      const mostSearchedWorkerType = Object.keys(workerTypeCount).length > 0
        ? Object.entries(workerTypeCount).sort(([,a], [,b]) => b - a)[0][0]
        : 'N/A';

      // NEW: Peak Activity Hour
      const hourCounts: Record<number, number> = {};
      events.forEach(e => {
        const hour = new Date(e.createdAt).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      });
      const hourEntries = Object.entries(hourCounts);
      let peakActivityHour = 'N/A';
      if (hourEntries.length > 0) {
        const sorted = hourEntries.sort(([,a], [,b]) => b - a);
        const hour = parseInt(sorted[0][0]);
        const count = sorted[0][1];
        const period = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
        peakActivityHour = `${displayHour}:00 ${period} (${count})`;
      }

      // NEW: Worker Utilization Rate
      const contactedWorkerIds = new Set(
        callClickEvents
          .filter(e => e.workerId)
          .map(e => e.workerId)
      );
      const utilizedCount = contactedWorkerIds.size;
      const workerUtilizationRate = allWorkers.length > 0
        ? `${((utilizedCount / allWorkers.length) * 100).toFixed(1)}% (${utilizedCount}/${allWorkers.length})`
        : '0% (0/0)';

      setUsers(allUsers);
      setWorkers(allWorkers);
      setMetrics({
        basic: {
          totalUsers: allUsers.length,
          totalWorkers: allWorkers.length,
          totalTypeSelections: typeOpenEvents.length,
          totalCallClicks: callClickEvents.length,
          totalAdClicks: adClickEvents.length,
          adClicksPic1: adPic1,
          adClicksPic2: adPic2,
          adClicksPic3: adPic3
        },
        advanced: {
          availabilityRate: `${availabilityRate}%`,
          callConversionRate: `${callConversionRate}%`,
          avgRatingsPerWorker: avgRatingsPerWorker,
          workerRatingCoverage: `${workerRatingCoverage}%`,
          userEngagementRatio: userEngagementRatio,
          avgDistanceContacted: `${avgDistanceContacted} km`,
          mostSearchedWorkerType: mostSearchedWorkerType.charAt(0).toUpperCase() + mostSearchedWorkerType.slice(1),
          peakActivityHour,
          workerUtilizationRate
        }
      });
      setLoading(false);
    } catch (error) {
      console.error('Failed to load data:', error);
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;

    try {
      clientDb.deleteUser(userId);
      setUsers(users.filter(u => u.id !== userId));
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  };

  const handleDeleteWorker = async (workerId: string) => {
    if (!confirm('Are you sure you want to delete this worker?')) return;

    try {
      clientDb.deleteWorker(workerId);
      setWorkers(workers.filter(w => w.id !== workerId));
      loadData(); // Reload to update metrics
    } catch (error) {
      console.error('Failed to delete worker:', error);
    }
  };

  const handleToggleAvailability = async (workerId: string, available: boolean) => {
    try {
      clientDb.updateWorkerAvailability(workerId, available);
      setWorkers(workers.map(w =>
        w.id === workerId ? { ...w, available } : w
      ));
      loadData(); // Reload to update metrics
    } catch (error) {
      console.error('Failed to update availability:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-600 font-medium">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-sky-50 to-blue-100 relative overflow-hidden">
      {/* Animated Background Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-sky-400 rounded-full opacity-20 blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500 rounded-full opacity-20 blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 w-72 h-72 bg-cyan-400 rounded-full opacity-15 blur-3xl animate-pulse delay-500" />
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-sky-400 rounded-full animate-float"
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

      <div className="relative z-10">
        {/* Header with Glassmorphism */}
        <div className="bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 shadow-[0_10px_50px_rgba(14,165,233,0.6)] relative overflow-hidden">
          {/* Animated waves */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white to-transparent animate-shimmer" />
          </div>
          
          {/* Rotating circles */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-4 border-white rounded-full animate-spin-slow" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-4 border-white rounded-full animate-spin-reverse" />
          </div>

          <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between relative z-10">
            <div className="flex items-center gap-4">
              <div className="bg-white/30 p-4 rounded-full backdrop-blur-md shadow-[0_0_30px_rgba(255,255,255,0.6)] animate-bounce-slow border-4 border-white/50">
                <TrendingUp className="w-8 h-8 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white tracking-tight drop-shadow-[0_0_15px_rgba(255,255,255,0.6)]">
                  Admin Dashboard
                </h1>
                <p className="text-sky-50 font-bold drop-shadow-lg">System Overview & Management</p>
              </div>
            </div>
            <Button
              onClick={onLogout}
              className="flex items-center gap-2 bg-white/20 border-2 border-white/50 text-white hover:bg-white/30 backdrop-blur-md shadow-[0_0_20px_rgba(255,255,255,0.4)] transition-all duration-300"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-6">
          <Tabs defaultValue="metrics" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-white/80 backdrop-blur-sm shadow-[0_0_30px_rgba(14,165,233,0.3)] border-2 border-sky-200/50 p-2">
              <TabsTrigger 
                value="metrics" 
                className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-sky-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(14,165,233,0.6)] transition-all duration-300"
              >
                <TrendingUp className="w-4 h-4" />
                Metrics
              </TabsTrigger>
              <TabsTrigger 
                value="users" 
                className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-sky-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(14,165,233,0.6)] transition-all duration-300"
              >
                <Users className="w-4 h-4" />
                Users
              </TabsTrigger>
              <TabsTrigger 
                value="workers" 
                className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-sky-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-[0_0_20px_rgba(14,165,233,0.6)] transition-all duration-300"
              >
                <Wrench className="w-4 h-4" />
                Workers
              </TabsTrigger>
            </TabsList>

            {/* Metrics Tab */}
            <TabsContent value="metrics" className="space-y-6">
              {metrics && (
                <>
                  {/* Basic Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-white/90 backdrop-blur-sm border-2 border-sky-200 shadow-[0_0_30px_rgba(14,165,233,0.3)] hover:shadow-[0_0_40px_rgba(14,165,233,0.5)] transition-all duration-300">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-600 font-bold">Total Users</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-4xl font-black text-sky-600 drop-shadow-lg">
                          {metrics.basic.totalUsers}
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/90 backdrop-blur-sm border-2 border-blue-200 shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:shadow-[0_0_40px_rgba(59,130,246,0.5)] transition-all duration-300">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-600 font-bold">Total Workers</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-4xl font-black text-blue-600 drop-shadow-lg">
                          {metrics.basic.totalWorkers}
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/90 backdrop-blur-sm border-2 border-purple-200 shadow-[0_0_30px_rgba(168,85,247,0.3)] hover:shadow-[0_0_40px_rgba(168,85,247,0.5)] transition-all duration-300">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-600 font-bold">Type Selections</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-4xl font-black text-purple-600 drop-shadow-lg">
                          {metrics.basic.totalTypeSelections}
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="bg-white/90 backdrop-blur-sm border-2 border-green-200 shadow-[0_0_30px_rgba(34,197,94,0.3)] hover:shadow-[0_0_40px_rgba(34,197,94,0.5)] transition-all duration-300">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-600 font-bold">Call Clicks</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-4xl font-black text-green-600 drop-shadow-lg">
                          {metrics.basic.totalCallClicks}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Ad Metrics */}
                  <Card className="bg-white/90 backdrop-blur-sm border-2 border-sky-200 shadow-[0_0_40px_rgba(14,165,233,0.4)]">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-gray-800">Advertisement Metrics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-sky-50 to-sky-100 p-5 rounded-xl border-2 border-sky-300 shadow-lg">
                          <p className="text-sm text-gray-600 font-semibold">Total Ad Clicks</p>
                          <p className="text-3xl font-black text-sky-600 mt-2">
                            {metrics.basic.totalAdClicks}
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-xl border-2 border-blue-300 shadow-lg">
                          <p className="text-sm text-gray-600 font-semibold">Ventura Bus (Ad 1)</p>
                          <p className="text-3xl font-black text-blue-600 mt-2">
                            {metrics.basic.adClicksPic1}
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-5 rounded-xl border-2 border-orange-300 shadow-lg">
                          <p className="text-sm text-gray-600 font-semibold">Al Faydhan (Ad 2)</p>
                          <p className="text-3xl font-black text-orange-600 mt-2">
                            {metrics.basic.adClicksPic2}
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-5 rounded-xl border-2 border-teal-300 shadow-lg">
                          <p className="text-sm text-gray-600 font-semibold">Al Muzdalifah (Ad 3)</p>
                          <p className="text-3xl font-black text-teal-600 mt-2">
                            {metrics.basic.adClicksPic3}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Advanced Metrics */}
                  <Card className="bg-white/90 backdrop-blur-sm border-2 border-indigo-200 shadow-[0_0_40px_rgba(99,102,241,0.4)]">
                    <CardHeader>
                      <CardTitle className="text-xl font-bold text-gray-800">Advanced Analytics</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="p-5 border-l-4 border-green-500 bg-gradient-to-r from-green-50 to-green-100 rounded-lg shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Worker Availability Rate</p>
                          <p className="text-3xl font-black text-green-700">
                            {metrics.advanced.availabilityRate}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Percentage of workers currently available
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Call Conversion Rate</p>
                          <p className="text-3xl font-black text-blue-700">
                            {metrics.advanced.callConversionRate}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Calls made per worker type selection
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-yellow-500 bg-gradient-to-r from-yellow-50 to-yellow-100 rounded-lg shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Avg Ratings Per Worker</p>
                          <p className="text-3xl font-black text-yellow-700">
                            {metrics.advanced.avgRatingsPerWorker}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Average number of ratings received
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-purple-500 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg shadow-[0_0_15px_rgba(168,85,247,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Rating Coverage</p>
                          <p className="text-3xl font-black text-purple-700">
                            {metrics.advanced.workerRatingCoverage}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Percentage of workers with ratings
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-pink-500 bg-gradient-to-r from-pink-50 to-pink-100 rounded-lg shadow-[0_0_15px_rgba(236,72,153,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">User Engagement Ratio</p>
                          <p className="text-3xl font-black text-pink-700">
                            {metrics.advanced.userEngagementRatio}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Average searches per user
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-cyan-500 bg-gradient-to-r from-cyan-50 to-cyan-100 rounded-lg shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Avg Distance Contacted</p>
                          <p className="text-3xl font-black text-cyan-700">
                            {metrics.advanced.avgDistanceContacted}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Average distance of workers called
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-orange-500 bg-gradient-to-r from-orange-50 to-orange-100 rounded-lg shadow-[0_0_15px_rgba(249,115,22,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Most Searched Type</p>
                          <p className="text-3xl font-black text-orange-700">
                            {metrics.advanced.mostSearchedWorkerType}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Most frequently searched worker type
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-indigo-500 bg-gradient-to-r from-indigo-50 to-indigo-100 rounded-lg shadow-[0_0_15px_rgba(99,102,241,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Peak Activity Hour</p>
                          <p className="text-3xl font-black text-indigo-700">
                            {metrics.advanced.peakActivityHour}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Hour with most activity
                          </p>
                        </div>

                        <div className="p-5 border-l-4 border-rose-500 bg-gradient-to-r from-rose-50 to-rose-100 rounded-lg shadow-[0_0_15px_rgba(244,63,94,0.3)]">
                          <p className="text-sm text-gray-700 font-semibold mb-2">Worker Utilization Rate</p>
                          <p className="text-3xl font-black text-rose-700">
                            {metrics.advanced.workerUtilizationRate}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Workers who have been contacted
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </TabsContent>

            {/* Users Tab */}
            <TabsContent value="users">
              <Card className="bg-white/90 backdrop-blur-sm border-2 border-sky-200 shadow-[0_0_40px_rgba(14,165,233,0.4)]">
                <CardHeader>
                  <CardTitle className="text-xl font-bold">Registered Users ({users.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {users.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-4 bg-gradient-to-r from-sky-50 to-blue-50 rounded-lg border-2 border-sky-200 shadow-md hover:shadow-lg transition-all"
                      >
                        <div>
                          <p className="font-bold text-gray-800">{user.phone}</p>
                          <p className="text-sm text-gray-600">
                            Joined: {new Date(user.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Button
                          onClick={() => handleDeleteUser(user.id)}
                          variant="destructive"
                          size="sm"
                          className="shadow-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {users.length === 0 && (
                      <p className="text-center text-gray-500 py-8">No users found</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Workers Tab */}
            <TabsContent value="workers">
              <Card className="bg-white/90 backdrop-blur-sm border-2 border-blue-200 shadow-[0_0_40px_rgba(59,130,246,0.4)]">
                <CardHeader>
                  <CardTitle className="text-xl font-bold">Registered Workers ({workers.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {workers.map((worker) => (
                      <div
                        key={worker.id}
                        className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200 shadow-md hover:shadow-lg transition-all"
                      >
                        <div className="flex items-center gap-4 flex-1">
                          {worker.photo_url ? (
                            <img
                              src={worker.photo_url}
                              alt={worker.name}
                              className="w-14 h-14 rounded-full object-cover border-4 border-sky-300 shadow-lg"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center border-4 border-sky-300 shadow-lg">
                              <span className="text-xl font-black text-white">
                                {worker.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                          <div className="flex-1">
                            <p className="font-bold text-gray-800">{worker.name}</p>
                            <p className="text-sm text-gray-600 capitalize">
                              {worker.service_type} • {worker.phone}
                            </p>
                            {worker.average_rating > 0 && (
                              <div className="flex items-center gap-1 mt-1">
                                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                                <span className="text-xs text-gray-600 font-semibold">
                                  {worker.average_rating.toFixed(1)} ({worker.ratings.length})
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-200">
                            <span className="text-sm text-gray-600 font-semibold">Available</span>
                            <Switch
                              checked={worker.available}
                              onCheckedChange={(checked) =>
                                handleToggleAvailability(worker.id, checked)
                              }
                            />
                          </div>
                          <Button
                            onClick={() => handleDeleteWorker(worker.id)}
                            variant="destructive"
                            size="sm"
                            className="shadow-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {workers.length === 0 && (
                      <p className="text-center text-gray-500 py-8">No workers found</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
