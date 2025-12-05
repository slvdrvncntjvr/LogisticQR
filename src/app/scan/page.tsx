'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Camera,
  X,
  Plus,
  Minus,
  MapPin,
  RotateCcw,
  Loader2,
  Package,
  AlertCircle,
  Home,
  CheckCircle,
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

interface ScannedItem {
  id: number;
  name: string;
  sku: string;
  category_name: string;
  quantity: number;
  location: string;
  reorder_threshold: number;
}

export default function ScanPage() {
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [scannedItem, setScannedItem] = useState<ScannedItem | null>(null);
  const [updating, setUpdating] = useState(false);
  const [customDialogOpen, setCustomDialogOpen] = useState(false);
  const [customQuantity, setCustomQuantity] = useState('');
  const [customAction, setCustomAction] = useState<'add' | 'remove'>('add');
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerRef = useRef<HTMLDivElement>(null);

  // Haptic feedback
  const vibrate = useCallback((pattern: number | number[] = 50) => {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  }, []);

  // Start scanner
  const startScanner = async () => {
    if (scanning) return;
    setCameraError(null);
    setScannedItem(null);
    setSuccessMessage(null);

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }

      const cameras = await Html5Qrcode.getCameras();
      if (cameras.length === 0) {
        setCameraError('No camera found on this device');
        return;
      }

      // Prefer back camera
      const backCamera = cameras.find((c) =>
        c.label.toLowerCase().includes('back') || c.label.toLowerCase().includes('rear')
      );
      const cameraId = backCamera?.id || cameras[0].id;

      await scannerRef.current.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        async (decodedText) => {
          vibrate();
          await handleScanSuccess(decodedText);
        },
        () => {} // Ignore scan errors
      );

      setScanning(true);
    } catch (err) {
      console.error('Camera error:', err);
      if (err instanceof Error) {
        if (err.message.includes('Permission')) {
          setCameraError('Camera permission denied. Please allow camera access and try again.');
        } else {
          setCameraError(`Failed to start camera: ${err.message}`);
        }
      } else {
        setCameraError('Failed to start camera');
      }
    }
  };

  // Stop scanner
  const stopScanner = async () => {
    if (scannerRef.current && scanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setScanning(false);
  };

  // Handle successful scan
  const handleScanSuccess = async (qrData: string) => {
    await stopScanner();
    setProcessing(true);

    try {
      const data = JSON.parse(qrData);
      if (!data.id) throw new Error('Invalid QR data');

      const res = await fetch(`/api/scan/item/${data.id}`);
      if (!res.ok) throw new Error('Item not found');

      const { item } = await res.json();
      setScannedItem(item);
      vibrate([50, 30, 50]);
    } catch (error) {
      console.error('Error processing scan:', error);
      setCameraError('Invalid QR code or item not found');
      vibrate([100, 50, 100, 50, 100]);
    } finally {
      setProcessing(false);
    }
  };

  // Update quantity
  const updateQuantity = async (action: 'add' | 'remove', quantity: number) => {
    if (!scannedItem || updating) return;
    setUpdating(true);

    try {
      const res = await fetch('/api/scan/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: scannedItem.id,
          action,
          quantity,
        }),
      });

      if (!res.ok) throw new Error('Failed to update');

      const { item, message } = await res.json();
      setScannedItem(item);
      setSuccessMessage(message);
      vibrate();

      // Clear success message after 2 seconds
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (error) {
      console.error('Error updating quantity:', error);
      vibrate([100, 50, 100]);
    } finally {
      setUpdating(false);
    }
  };

  // Handle custom quantity
  const handleCustomSubmit = () => {
    const qty = parseInt(customQuantity);
    if (qty > 0) {
      updateQuantity(customAction, qty);
      setCustomDialogOpen(false);
      setCustomQuantity('');
    }
  };

  // Handle location change
  const handleLocationChange = async () => {
    if (!scannedItem || !newLocation.trim()) return;
    setUpdating(true);

    try {
      const res = await fetch(`/api/items/${scannedItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: newLocation }),
      });

      if (!res.ok) throw new Error('Failed to update location');

      const { item } = await res.json();
      setScannedItem(item);
      setSuccessMessage(`Location updated to ${newLocation}`);
      setLocationDialogOpen(false);
      setNewLocation('');
      vibrate();

      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (error) {
      console.error('Error updating location:', error);
      vibrate([100, 50, 100]);
    } finally {
      setUpdating(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 p-4 flex items-center justify-between bg-gradient-to-b from-black/50 to-transparent">
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:bg-white/20"
          onClick={() => router.push('/dashboard')}
        >
          <Home className="w-6 h-6" />
        </Button>
        <h1 className="text-white font-bold text-lg">QR Scanner</h1>
        <div className="w-10" /> {/* Spacer */}
      </div>

      {/* Camera View */}
      <div className="flex-1 flex items-center justify-center relative" ref={scannerContainerRef}>
        {/* Scanner Container */}
        <div
          id="qr-reader"
          className={`w-full max-w-md aspect-square ${scanning ? '' : 'hidden'}`}
        />

        {/* Start Button (when not scanning) */}
        {!scanning && !scannedItem && !processing && (
          <div className="text-center px-4">
            {cameraError ? (
              <div className="bg-red-500/20 text-red-200 px-6 py-4 rounded-xl mb-6">
                <AlertCircle className="w-8 h-8 mx-auto mb-2" />
                <p>{cameraError}</p>
              </div>
            ) : (
              <div className="mb-8">
                <Camera className="w-24 h-24 mx-auto text-white/50 mb-4" />
                <p className="text-white/70 text-lg">Tap to start scanning</p>
              </div>
            )}
            <Button
              onClick={startScanner}
              size="lg"
              className="h-16 px-12 text-xl bg-green-600 hover:bg-green-700 rounded-2xl shadow-lg"
            >
              <Camera className="w-6 h-6 mr-3" />
              Start Scanning
            </Button>
          </div>
        )}

        {/* Processing State */}
        {processing && (
          <div className="text-center">
            <Loader2 className="w-16 h-16 mx-auto text-white animate-spin mb-4" />
            <p className="text-white text-xl">Processing...</p>
          </div>
        )}
      </div>

      {/* Success Toast */}
      {successMessage && (
        <div className="absolute top-20 left-4 right-4 z-20">
          <div className="bg-green-600 text-white px-4 py-3 rounded-xl flex items-center justify-center shadow-lg">
            <CheckCircle className="w-5 h-5 mr-2" />
            {successMessage}
          </div>
        </div>
      )}

      {/* Scanned Item Card & Actions */}
      {scannedItem && (
        <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl max-h-[60vh] overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Item Info */}
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Package className="w-5 h-5 text-blue-600" />
                  <h2 className="text-xl font-bold text-gray-900">{scannedItem.name}</h2>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge variant="secondary" className="text-base">
                    {scannedItem.sku}
                  </Badge>
                  <Badge variant="outline">{scannedItem.category_name}</Badge>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setScannedItem(null)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-blue-600 font-medium">Current Stock</p>
                  <p className={`text-3xl font-bold ${
                    scannedItem.quantity <= scannedItem.reorder_threshold
                      ? 'text-red-600'
                      : 'text-blue-700'
                  }`}>
                    {scannedItem.quantity}
                  </p>
                  <p className="text-xs text-blue-500">units</p>
                </CardContent>
              </Card>
              <Card className="bg-gray-50">
                <CardContent className="p-4 text-center">
                  <p className="text-sm text-gray-600 font-medium">Location</p>
                  <p className="text-2xl font-bold text-gray-900">{scannedItem.location}</p>
                  <button
                    onClick={() => {
                      setNewLocation(scannedItem.location);
                      setLocationDialogOpen(true);
                    }}
                    className="text-xs text-blue-600 hover:underline mt-1"
                  >
                    Change
                  </button>
                </CardContent>
              </Card>
            </div>

            {/* Add Stock Buttons */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                <Plus className="w-4 h-4 mr-1 text-green-600" />
                Add Stock
              </p>
              <div className="grid grid-cols-4 gap-3">
                {[1, 5, 10].map((qty) => (
                  <Button
                    key={qty}
                    variant="outline"
                    className="h-16 text-lg font-bold border-green-300 text-green-700 hover:bg-green-50"
                    onClick={() => updateQuantity('add', qty)}
                    disabled={updating}
                  >
                    +{qty}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  className="h-16 text-base font-bold border-green-300 text-green-700 hover:bg-green-50"
                  onClick={() => {
                    setCustomAction('add');
                    setCustomDialogOpen(true);
                  }}
                  disabled={updating}
                >
                  Custom
                </Button>
              </div>
            </div>

            {/* Remove Stock Buttons */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3 flex items-center">
                <Minus className="w-4 h-4 mr-1 text-red-600" />
                Remove Stock
              </p>
              <div className="grid grid-cols-4 gap-3">
                {[1, 5, 10].map((qty) => (
                  <Button
                    key={qty}
                    variant="outline"
                    className="h-16 text-lg font-bold border-red-300 text-red-700 hover:bg-red-50"
                    onClick={() => updateQuantity('remove', qty)}
                    disabled={updating || scannedItem.quantity === 0}
                  >
                    -{qty}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  className="h-16 text-base font-bold border-red-300 text-red-700 hover:bg-red-50"
                  onClick={() => {
                    setCustomAction('remove');
                    setCustomDialogOpen(true);
                  }}
                  disabled={updating || scannedItem.quantity === 0}
                >
                  Custom
                </Button>
              </div>
            </div>

            {/* Scan Next Button */}
            <Button
              className="w-full h-14 text-lg bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                setScannedItem(null);
                startScanner();
              }}
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              Scan Next Item
            </Button>
          </div>
        </div>
      )}

      {/* Custom Quantity Dialog */}
      <Dialog open={customDialogOpen} onOpenChange={setCustomDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {customAction === 'add' ? 'Add' : 'Remove'} Custom Quantity
            </DialogTitle>
            <DialogDescription>
              Enter the number of units to {customAction === 'add' ? 'add to' : 'remove from'} stock
            </DialogDescription>
          </DialogHeader>
          <Input
            type="number"
            min="1"
            value={customQuantity}
            onChange={(e) => setCustomQuantity(e.target.value)}
            placeholder="Enter quantity"
            className="text-center text-2xl h-14"
            autoFocus
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setCustomDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCustomSubmit}
              disabled={!customQuantity || parseInt(customQuantity) <= 0}
              className={customAction === 'add' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
            >
              {customAction === 'add' ? 'Add' : 'Remove'} {customQuantity || '0'} Units
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Location Change Dialog */}
      <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <MapPin className="w-5 h-5 mr-2" />
              Change Location
            </DialogTitle>
            <DialogDescription>
              Update the storage location for this item
            </DialogDescription>
          </DialogHeader>
          <Input
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
            placeholder="e.g., A-1, Shelf B-3"
            className="text-center text-xl h-12"
            autoFocus
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setLocationDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleLocationChange}
              disabled={!newLocation.trim() || updating}
            >
              {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
