export interface OrderItem {
  id: string;
  comboId: string;
  designNo: string;
  level1: string;
  level2: string;
  set: string;
  brand: string;
  color: string;
  polish: string;
  style: string;
  size: string;
  dummy7: string;
  dummy8: string;
  mrp: number;
  purchasePrice: number;
  quantity: number;
  grams: number;
}

export type OrderItemField = keyof OrderItem;

export interface ParsingResult {
  items: Omit<OrderItem, 'id'>[];
}

export interface JewelryItem {
  [key: string]: string; // Allow dynamic access
  "PO Number"?: string;
  "Date"?: string;   // Column B (Index 1)
  "PO NO"?: string;
  "D.NO": string;
  "Level1"?: string; // Product Name (Col E)
  "Level2"?: string; // Sub Category (Col F)
  "Set"?: string;    // Set info (Col G)
  "COLOR": string;
  "POLISH": string;
  "STYLE": string;
  "SIZE": string;
  "QTY": string;
  "gram": string;    // Gram info (Col R)
  "DMY7"?: string;
  "DMY8"?: string;
}

export interface MatchedItem {
  data: JewelryItem;
  imageFile: File | null;
  imagePreviewUrl: string | null;
}

export interface ProcessingStatus {
  total: number;
  processed: number;
  message: string;
}