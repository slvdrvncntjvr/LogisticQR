import { NextResponse } from 'next/server';
import { getTransactions, getAllUsers, seedDatabase } from '@/lib/db';

export async function GET(request: Request) {
  try {
    await seedDatabase();
    
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');
    const actionType = searchParams.get('action');
    const userId = searchParams.get('user_id');

    const transactions = getTransactions({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      actionType: actionType || undefined,
      userId: userId ? parseInt(userId) : undefined,
    });

    const users = getAllUsers();

    return NextResponse.json({ transactions, users });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}
