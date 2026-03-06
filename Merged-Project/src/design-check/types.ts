
export interface PurchaseRecord {
  id: string;
  designNo: string;
  style: string;
  color: string;
  polish: string;
  billDate: string;
  combinationId: string;
  itemName: string;
  customerName: string;
  custTelephone: string;
  segment: number; // To track if it's from Group 1, Group 2, etc.
}

export type ViewType = 'home' | 'dataset';
