import { NextResponse } from 'next/server';
import { getItemById, updateItem, createTransaction } from '@/lib/db';
import { verifySession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { item_id, action, quantity } = await request.json();

    if (!item_id || !action || !quantity) {
      return NextResponse.json(
        { error: 'Missing required fields: item_id, action, quantity' },
        { status: 400 }
      );
    }

    const item = getItemById(item_id);
    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const quantityChange = action === 'add' ? Math.abs(quantity) : -Math.abs(quantity);
    const newQuantity = Math.max(0, item.quantity + quantityChange);

    // Update item quantity
    updateItem(item_id, {
      quantity: newQuantity,
      last_scanned_at: new Date().toISOString(),
    });

    // Create transaction record
    createTransaction({
      item_id,
      user_id: session.userId,
      action_type: action,
      quantity_change: quantityChange,
      quantity_before: item.quantity,
      quantity_after: newQuantity,
    });

    // Get updated item
    const updatedItem = getItemById(item_id);

    return NextResponse.json({
      success: true,
      item: updatedItem,
      message: `${action === 'add' ? 'Added' : 'Removed'} ${Math.abs(quantity)} unit(s)`,
    });
  } catch (error) {
    console.error('Error updating scan:', error);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}
