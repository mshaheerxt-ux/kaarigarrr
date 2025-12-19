'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AdsCarousel } from '@/components/AdsCarousel';
import { LogOut, Wrench, Zap, Hammer, Paintbrush, HardHat, Grid3x3 } from 'lucide-react';
import type { User } from '@/lib/database';

interface UserDashboardProps {
  user: User;
  onLogout: () => void;
  onSelectWorkerType: (type: string) => void;
}

const workerTypes = [
  { value: 'plumber', label: 'Plumber', icon: Wrench, color: 'bg-blue-500' },
  { value: 'electrician', label: 'Electrician', icon: Zap, color: 'bg-yellow-500' },
  { value: 'carpenter', label: 'Carpenter', icon: Hammer, color: 'bg-orange-500' },
  { value: 'painter', label: 'Painter', icon: Paintbrush, color: 'bg-purple-500' },
  { value: 'mason', label: 'Mason', icon: HardHat, color: 'bg-gray-500' },
  { value: 'tiler', label: 'Tiler', icon: Grid3x3, color: 'bg-teal-500' }
];

export function UserDashboard({ user, onLogout, onSelectWorkerType }: UserDashboardProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-sky-50 to-blue-100 relative overflow-hidden">
      {/* Animated Background Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-96 h-96 bg-sky-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-glow" />
        <div className="absolute top-40 right-20 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-glow animation-delay-2000" />
        <div className="absolute bottom-20 left-1/3 w-96 h-96 bg-cyan-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-glow animation-delay-4000" />
      </div>

      {/* Floating Particles */}
      <div className="fixed inset-0 pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-sky-400 rounded-full opacity-30 animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 6}s`,
              animationDuration: `${6 + Math.random() * 4}s`,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <div className="relative bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 text-white p-6 shadow-2xl shadow-sky-500/50">
        {/* Animated Wave Effect */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white to-transparent animate-shimmer" />
        </div>
        
        {/* Rotating Circles */}
        <div className="absolute top-4 right-20 w-20 h-20 border-4 border-white/20 rounded-full animate-spin-slow" />
        <div className="absolute bottom-4 left-20 w-16 h-16 border-4 border-white/20 rounded-full animate-spin-reverse" />

        <div className="relative max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg shadow-white/50 animate-bounce-slow">
              <Wrench className="w-10 h-10 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tight drop-shadow-lg animate-pulse">KAARIGAR</h1>
              <p className="text-sky-100 text-sm font-semibold">Find Local Maintenance Workers Instantly</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="px-6 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg font-semibold transition-all duration-300 shadow-lg hover:shadow-[0_0_20px_rgba(255,255,255,0.5)] hover:scale-105"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Ads Section */}
        <AdsCarousel user={user} />

        {/* Worker Types Section */}
        <Card className="bg-white/90 backdrop-blur-sm border-2 border-sky-200 shadow-[0_0_30px_rgba(14,165,233,0.3)]">
          <CardHeader>
            <CardTitle className="text-xl text-gray-800">Find a Worker</CardTitle>
            <p className="text-sm text-gray-600 mt-1">
              Select the type of service you need
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {workerTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.value}
                    onClick={() => onSelectWorkerType(type.value)}
                    className="group relative overflow-hidden rounded-2xl bg-white border-2 border-gray-200 hover:border-sky-500 transition-all duration-300 shadow-md hover:shadow-2xl hover:shadow-sky-500/30 p-8 text-left transform hover:-translate-y-1"
                  >
                    <div className="flex flex-col items-center gap-4">
                      <div className={`${type.color} p-5 rounded-2xl text-white group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg`}>
                        <Icon className="w-10 h-10" />
                      </div>
                      <span className="text-xl font-bold text-gray-800 group-hover:text-sky-600 transition-colors">
                        {type.label}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-sky-500/0 to-blue-500/0 group-hover:from-sky-500/10 group-hover:to-blue-500/10 transition-all duration-300" />
                    
                    {/* Shine effect on hover */}
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white to-transparent animate-pulse" />
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="bg-sky-50 border-sky-200 shadow-lg">
          <CardContent className="pt-6">
            <p className="text-sm text-gray-700 text-center">
              📍 We'll show you the nearest available workers based on your location
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
