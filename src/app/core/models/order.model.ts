export type PackageId = 'basic' | 'standard' | 'premium';

export interface PricingPackage {
  id: PackageId;
  name: string;
  price: number;
  highlight?: boolean;
  perks: string[];
}

/** Đơn đặt thiệp (chưa có backend: lưu trong localStorage) */
export interface WeddingOrder {
  code: string;
  createdAt: string;
  templateId: string;
  packageId: PackageId;
  groomName: string;
  brideName: string;
  weddingDate: string;
  ceremonyTime: string;
  feastTime: string;
  venue: string;
  contactName: string;
  phone: string;
  email: string;
  note: string;
}

export interface ContactMessage {
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}
