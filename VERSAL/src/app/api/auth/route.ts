import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, phone, password, userType, name, photo, serviceType, lat, lng } = body;

    // Remove spaces from phone number
    const cleanPhone = phone?.replace(/\s/g, '') || '';

    if (action === 'login') {
      // Login logic
      if (!cleanPhone || !password) {
        return NextResponse.json(
          { error: 'Phone number and password are required' },
          { status: 400 }
        );
      }

      if (userType === 'user') {
        // Check for admin credentials
        if (cleanPhone === 'StrayTech' && password === 'MSZMSZ69') {
          return NextResponse.json({
            success: true,
            userType: 'admin',
            user: {
              id: 'admin',
              phone: 'StrayTech',
              name: 'Admin'
            }
          });
        }

        // Regular user login
        const user = db.findUserByPhone(cleanPhone);
        if (!user || user.password !== password) {
          return NextResponse.json(
            { error: 'Invalid credentials. Please check your phone number and password.' },
            { status: 401 }
          );
        }

        return NextResponse.json({
          success: true,
          userType: 'user',
          user: {
            id: user.id,
            phone: user.phone,
            created_at: user.created_at
          }
        });
      } else if (userType === 'worker') {
        // Worker login
        const worker = db.findWorkerByPhone(cleanPhone);
        if (!worker || worker.password !== password) {
          return NextResponse.json(
            { error: 'Invalid credentials. Please check your phone number and password.' },
            { status: 401 }
          );
        }

        return NextResponse.json({
          success: true,
          userType: 'worker',
          user: worker
        });
      }

      return NextResponse.json(
        { error: 'Invalid user type' },
        { status: 400 }
      );
    } else if (action === 'register') {
      // Registration logic
      if (!cleanPhone || !password) {
        return NextResponse.json(
          { error: 'Phone number and password are required' },
          { status: 400 }
        );
      }

      if (userType === 'user') {
        // Check if user already exists
        const existingUser = db.findUserByPhone(cleanPhone);
        if (existingUser) {
          return NextResponse.json(
            { error: 'User with this phone number already exists' },
            { status: 400 }
          );
        }

        const user = db.createUser(cleanPhone, password);
        return NextResponse.json({
          success: true,
          userType: 'user',
          user: {
            id: user.id,
            phone: user.phone,
            created_at: user.created_at
          }
        });
      } else if (userType === 'worker') {
        // Worker registration
        if (!name || !serviceType || lat === undefined || lng === undefined) {
          return NextResponse.json(
            { error: 'All fields are required for worker registration' },
            { status: 400 }
          );
        }

        // Check if worker already exists
        const existingWorker = db.findWorkerByPhone(cleanPhone);
        if (existingWorker) {
          return NextResponse.json(
            { error: 'Worker with this phone number already exists' },
            { status: 400 }
          );
        }

        const worker = db.createWorker({
          phone: cleanPhone,
          password,
          name,
          photo_url: photo || '',
          service_type: serviceType,
          lat,
          lng,
          available: true
        });

        return NextResponse.json({
          success: true,
          userType: 'worker',
          user: worker
        });
      }

      return NextResponse.json(
        { error: 'Invalid user type' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
