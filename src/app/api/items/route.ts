import { NextResponse } from 'next/server';
import { getAllItems, createItem, getAllCategories, seedDatabase } from '@/lib/db';
import { generateQRCode } from '@/lib/qr';

export async function GET() {
  try {
    await seedDatabase();
    const items = getAllItems();
    return NextResponse.json({ items });
  } catch (error) {
    console.error('Error fetching items:', error);
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    // Validate required fields
    const required = ['name', 'sku', 'category_id', 'location'];
    for (const field of required) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    // Generate QR code
    const qrData = { id: 0, sku: data.sku.toUpperCase(), name: data.name };
    
    // Create item first to get ID
    const item = createItem({
      name: data.name,
      sku: data.sku.toUpperCase(),
      category_id: parseInt(data.category_id),
      quantity: parseInt(data.quantity) || 0,
      location: data.location,
      reorder_threshold: parseInt(data.reorder_threshold) || 10,
    });

    if (!item) {
      return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
    }

    // Update QR data with actual ID and generate image
    qrData.id = item.id;
    const qrImage = await generateQRCode(qrData);

    // Update item with QR code
    const { updateItem } = await import('@/lib/db');
    const updatedItem = updateItem(item.id, {
      qr_image: qrImage,
      qr_data: JSON.stringify(qrData),
    });

    return NextResponse.json({ item: updatedItem });
  } catch (error) {
    console.error('Error creating item:', error);
    return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
  }
}

// Get categories for dropdown
export async function OPTIONS() {
  try {
    const categories = getAllCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}
