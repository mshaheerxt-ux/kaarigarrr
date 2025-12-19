import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const serviceType = searchParams.get('serviceType');
    const workerId = searchParams.get('workerId');

    if (workerId) {
      const worker = db.findWorkerById(workerId);
      if (!worker) {
        return NextResponse.json({ error: 'Worker not found' }, { status: 404 });
      }
      return NextResponse.json({ worker });
    }

    if (serviceType) {
      const workers = db.getWorkersByType(serviceType);
      return NextResponse.json({ workers });
    }

    const workers = db.getAllWorkers();
    return NextResponse.json({ workers });
  } catch (error) {
    console.error('Error fetching workers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { workerId, updates } = body;

    if (!workerId) {
      return NextResponse.json(
        { error: 'Worker ID is required' },
        { status: 400 }
      );
    }

    const updatedWorker = db.updateWorker(workerId, updates);
    
    if (!updatedWorker) {
      return NextResponse.json(
        { error: 'Worker not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      worker: updatedWorker
    });
  } catch (error) {
    console.error('Error updating worker:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const workerId = searchParams.get('workerId');

    if (!workerId) {
      return NextResponse.json(
        { error: 'Worker ID is required' },
        { status: 400 }
      );
    }

    db.deleteWorker(workerId);

    return NextResponse.json({
      success: true,
      message: 'Worker deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting worker:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, workerId, userId, rating } = body;

    if (action === 'rate') {
      if (!workerId || !userId || !rating) {
        return NextResponse.json(
          { error: 'Worker ID, User ID, and rating are required' },
          { status: 400 }
        );
      }

      db.addWorkerRating(workerId, userId, rating);

      // Log the rating event
      db.logEvent({
        type: 'worker_rated',
        user_id: userId,
        worker_id: workerId,
        meta: { rating }
      });

      const updatedWorker = db.findWorkerById(workerId);

      return NextResponse.json({
        success: true,
        worker: updatedWorker
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error processing worker action:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
