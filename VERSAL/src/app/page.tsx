'use client'
import { useState, useEffect } from 'react';
import { AuthForm } from '@/components/AuthForm';
import { UserDashboard } from '@/components/UserDashboard';
import { WorkerDashboard } from '@/components/WorkerDashboard';
import { AdminDashboard } from '@/components/AdminDashboard';
import { WorkerResults } from '@/components/WorkerResults';
import type { User, Worker } from '@/lib/database-client';
import { sdk } from "@farcaster/miniapp-sdk";
import { useAddMiniApp } from "@/hooks/useAddMiniApp";
import { useQuickAuth } from "@/hooks/useQuickAuth";
import { useIsInFarcaster } from "@/hooks/useIsInFarcaster";

type UserType = 'user' | 'worker' | 'admin';
type View = 'auth' | 'user-dashboard' | 'worker-dashboard' | 'admin-dashboard' | 'worker-results';

export default function Home() {
    const { addMiniApp } = useAddMiniApp();
    const isInFarcaster = useIsInFarcaster()
    useQuickAuth(isInFarcaster)
    useEffect(() => {
      const tryAddMiniApp = async () => {
        try {
          await addMiniApp()
        } catch (error) {
          console.error('Failed to add mini app:', error)
        }

      }

    

      tryAddMiniApp()
    }, [addMiniApp])
    useEffect(() => {
      const initializeFarcaster = async () => {
        try {
          await new Promise(resolve => setTimeout(resolve, 100))
          
          if (document.readyState !== 'complete') {
            await new Promise<void>(resolve => {
              if (document.readyState === 'complete') {
                resolve()
              } else {
                window.addEventListener('load', () => resolve(), { once: true })
              }

            })
          }

    

          await sdk.actions.ready()
          console.log('Farcaster SDK initialized successfully - app fully loaded')
        } catch (error) {
          console.error('Failed to initialize Farcaster SDK:', error)
          
          setTimeout(async () => {
            try {
              await sdk.actions.ready()
              console.log('Farcaster SDK initialized on retry')
            } catch (retryError) {
              console.error('Farcaster SDK retry failed:', retryError)
            }

          }, 1000)
        }

      }

    

      initializeFarcaster()
    }, [])
  const [view, setView] = useState<View>('auth');
  const [currentUser, setCurrentUser] = useState<User | Worker | null>(null);
  const [userType, setUserType] = useState<UserType | null>(null);
  const [selectedWorkerType, setSelectedWorkerType] = useState<string>('');

  useEffect(() => {
    // Check if user is logged in (from localStorage)
    const savedUser = localStorage.getItem('kaarigari_user');
    const savedUserType = localStorage.getItem('kaarigari_usertype');

    if (savedUser && savedUserType) {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
        setUserType(savedUserType as UserType);
        
        if (savedUserType === 'admin') {
          setView('admin-dashboard');
        } else if (savedUserType === 'worker') {
          setView('worker-dashboard');
        } else {
          setView('user-dashboard');
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
        localStorage.removeItem('kaarigari_user');
        localStorage.removeItem('kaarigari_usertype');
      }
    }
  }, []);

  const handleAuthSuccess = (user: User | Worker, type: UserType) => {
    setCurrentUser(user);
    setUserType(type);
    
    // Save to localStorage
    localStorage.setItem('kaarigari_user', JSON.stringify(user));
    localStorage.setItem('kaarigari_usertype', type);

    if (type === 'admin') {
      setView('admin-dashboard');
    } else if (type === 'worker') {
      setView('worker-dashboard');
    } else {
      setView('user-dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserType(null);
    setView('auth');
    localStorage.removeItem('kaarigari_user');
    localStorage.removeItem('kaarigari_usertype');
  };

  const handleSelectWorkerType = (type: string) => {
    setSelectedWorkerType(type);
    setView('worker-results');
  };

  const handleWorkerUpdate = (updates: Partial<Worker>) => {
    if (currentUser && userType === 'worker') {
      const updatedWorker = { ...currentUser, ...updates } as Worker;
      setCurrentUser(updatedWorker);
      localStorage.setItem('kaarigari_user', JSON.stringify(updatedWorker));
    }
  };

  const handleBackToUserDashboard = () => {
    setView('user-dashboard');
    setSelectedWorkerType('');
  };

  if (view === 'auth') {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />;
  }

  if (view === 'admin-dashboard') {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  if (view === 'worker-dashboard' && currentUser && userType === 'worker') {
    return (
      <WorkerDashboard
        worker={currentUser as Worker}
        onLogout={handleLogout}
        onUpdate={handleWorkerUpdate}
      />
    );
  }

  if (view === 'worker-results' && currentUser && userType === 'user') {
    return (
      <WorkerResults
        serviceType={selectedWorkerType}
        user={currentUser as User}
        onBack={handleBackToUserDashboard}
      />
    );
  }

  if (view === 'user-dashboard' && currentUser && userType === 'user') {
    return (
      <UserDashboard
        user={currentUser as User}
        onLogout={handleLogout}
        onSelectWorkerType={handleSelectWorkerType}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-100 flex items-center justify-center">
      <p className="text-gray-600">Loading...</p>
    </div>
  );
}
