import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const users = db.getAllUsers();
    const workers = db.getAllWorkers();
    const events = db.getEvents();

    // Basic metrics
    const totalUsers = users.length;
    const totalWorkers = workers.length;

    // Event-based metrics
    const typeOpenEvents = events.filter(e => e.type === 'type_open');
    const callClickEvents = events.filter(e => e.type === 'call_click');
    const adClickEvents = events.filter(e => e.type === 'ad_click');
    const workerRatedEvents = events.filter(e => e.type === 'worker_rated');

    const totalTypeSelections = typeOpenEvents.length;
    const totalCallClicks = callClickEvents.length;
    const totalAdClicks = adClickEvents.length;

    // Ad breakdown
    const adClicksPic1 = adClickEvents.filter(
      e => e.meta && typeof e.meta === 'object' && 'ad' in e.meta && e.meta.ad === 'pic1'
    ).length;
    const adClicksPic2 = adClickEvents.filter(
      e => e.meta && typeof e.meta === 'object' && 'ad' in e.meta && e.meta.ad === 'pic2'
    ).length;
    const adClicksPic3 = adClickEvents.filter(
      e => e.meta && typeof e.meta === 'object' && 'ad' in e.meta && e.meta.ad === 'pic3'
    ).length;

    // Advanced metrics
    const availableWorkers = workers.filter(w => w.available).length;
    const availabilityRate = totalWorkers > 0 
      ? ((availableWorkers / totalWorkers) * 100).toFixed(1)
      : '0';

    const callConversionRate = totalTypeSelections > 0
      ? ((totalCallClicks / totalTypeSelections) * 100).toFixed(1)
      : '0';

    const avgRatingsPerWorker = totalWorkers > 0
      ? (workerRatedEvents.length / totalWorkers).toFixed(1)
      : '0';

    const ratedWorkers = workers.filter(w => w.ratings && w.ratings.length > 0).length;
    const workerRatingCoverage = totalWorkers > 0
      ? ((ratedWorkers / totalWorkers) * 100).toFixed(1)
      : '0';

    // User engagement ratio
    const userEngagement = totalUsers > 0
      ? ((totalTypeSelections / totalUsers)).toFixed(2)
      : '0';

    return NextResponse.json({
      basic: {
        totalUsers,
        totalWorkers,
        totalTypeSelections,
        totalCallClicks,
        totalAdClicks,
        adClicksPic1,
        adClicksPic2,
        adClicksPic3
      },
      advanced: {
        availabilityRate: `${availabilityRate}%`,
        callConversionRate: `${callConversionRate}%`,
        avgRatingsPerWorker,
        workerRatingCoverage: `${workerRatingCoverage}%`,
        userEngagementRatio: userEngagement
      }
    });
  } catch (error) {
    console.error('Error fetching metrics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
