import { NextResponse } from 'next/server';
import { getItemById, updateItem, deleteItem } from '@/lib/db';
import { generateQRCode } from '@/lib/qr';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const itemId = parseInt(id);
    
    if (isNaN(itemId)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const item = getItemById(itemId);
    
    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ item });
  } catch (error) {
    console.error('Error fetching item:', error);
    return NextResponse.json({ error: 'Failed to fetch item' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const itemId = parseInt(id);
    
    if (isNaN(itemId)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const data = await request.json();
    const existingItem = getItemById(itemId);
    
    if (!existingItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    // Prepare update data
    const updateData: Record<string, string | number> = {};
    
    if (data.name) updateData.name = data.name;
    if (data.sku) updateData.sku = data.sku.toUpperCase();
    if (data.category_id) updateData.category_id = parseInt(data.category_id);
    if (data.quantity !== undefined) updateData.quantity = parseInt(data.quantity);
    if (data.location) updateData.location = data.location;
    if (data.reorder_threshold !== undefined) updateData.reorder_threshold = parseInt(data.reorder_threshold);

    // If name or SKU changed, regenerate QR code
    if (data.name || data.sku) {
      const qrData = {
        id: itemId,
        sku: (data.sku || existingItem.sku).toUpperCase(),
        name: data.name || existingItem.name,
      };
      const qrImage = await generateQRCode(qrData);
      updateData.qr_image = qrImage;
      updateData.qr_data = JSON.stringify(qrData);
    }

    const updatedItem = updateItem(itemId, updateData);
    return NextResponse.json({ item: updatedItem });
  } catch (error) {
    console.error('Error updating item:', error);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const itemId = parseInt(id);
    
    if (isNaN(itemId)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const existingItem = getItemById(itemId);
    
    if (!existingItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    deleteItem(itemId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting item:', error);
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
