export interface ItemFormData {
  barcode: string;
  category: string;
  weight: number;
  material: string;
  stoneType?: string;
  purchaseCost: number;
  sellingPrice: number;
  status: string;
  parentFsetId?: string;
  notes?: string;
}

export interface SaleFormData {
  barcode: string;
  salePrice: number;
  paymentMethod: string;
  invoiceNumber?: string;
  customerName?: string;
}

export interface DashboardStats {
  totalItems: number;
  availableItems: number;
  soldItems: number;
  reservedItems: number;
  totalInventoryValue: number;
  todaySales: number;
  todayRevenue: number;
  monthSales: number;
  monthRevenue: number;
}

export interface SalesSummary {
  totalSold: number;
  totalRevenue: number;
  byCategory: Record<string, { count: number; revenue: number }>;
  fsetSold: number;
  singleSold: number;
}
