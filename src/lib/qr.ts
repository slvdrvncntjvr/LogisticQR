import QRCode from 'qrcode';

export interface QRData {
  id: number;
  sku: string;
  name: string;
}

export async function generateQRCode(data: QRData): Promise<string> {
  const qrDataString = JSON.stringify(data);
  
  const qrImage = await QRCode.toDataURL(qrDataString, {
    width: 300,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
    errorCorrectionLevel: 'M',
  });

  return qrImage;
}

export function parseQRData(qrString: string): QRData | null {
  try {
    const data = JSON.parse(qrString);
    if (data.id && data.sku && data.name) {
      return data as QRData;
    }
    return null;
  } catch {
    return null;
  }
}
