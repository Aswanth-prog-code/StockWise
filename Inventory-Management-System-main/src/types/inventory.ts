export type PageId =
  | 'dashboard'
  | 'items'
  | 'lots'
  | 'issues'
  | 'fifo'
  | 'lifo'
  | 'comparison'
  | 'transactions'
  | 'reports'
  | 'settings';

export type ValuationMethod = 'FIFO' | 'LIFO';

export interface HealthResponse {
  service: string;
  timestamp: string;
  status: 'UP' | 'DOWN';
  databaseProduct?: string;
  databaseVersion?: string;
  jdbcDriver?: string;
  error?: string;
}

export interface Item {
  itemId: number;
  itemName: string;
  category: string;
  description: string;
  unit: string;
  reorderLevel: number;
  createdAt: string;
  updatedAt: string;
  availableStock: number;
}

export interface ItemRequest {
  itemName: string;
  category: string;
  description: string;
  unit: string;
  reorderLevel: number;
}

export interface PurchaseLot {
  lotId: number;
  itemId: number;
  itemName: string;
  purchaseDate: string;
  purchasedQuantity: number;
  unitPurchasePrice: number;
  totalPurchaseCost: number;
  remainingQuantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseLotRequest {
  itemId: number;
  purchaseDate: string;
  purchasedQuantity: number;
  unitPurchasePrice: number;
}

export interface IssueDetail {
  detailId: number;
  issueId: number;
  lotId: number;
  lotPurchaseDate: string;
  issuedQuantity: number;
  unitPrice: number;
  subtotalCost: number;
}

export interface StockIssue {
  issueId: number;
  itemId: number;
  itemName: string;
  issueDate: string;
  issueQuantity: number;
  issueMethod: ValuationMethod;
  totalIssueCost: number;
  createdAt: string;
  details: IssueDetail[];
}

export interface StockIssueRequest {
  itemId: number;
  issueDate: string;
  issueQuantity: number;
  issueMethod: ValuationMethod;
}

export interface LotConsumptionStep {
  orderIndex: number;
  lotId: number;
  purchaseDate: string;
  originalQuantity: number;
  availableBeforeIssue: number;
  issuedQuantity: number;
  remainingQuantity: number;
  unitPrice: number;
  stepIssueCost: number;
  closingValue: number;
  operationNote: string;
}

export interface ValuationResult {
  method: ValuationMethod;
  dataStructure: string;
  itemId: number;
  itemName: string;
  requestedIssueQuantity: number;
  totalOriginalQuantity: number;
  totalOriginalCost: number;
  totalIssueCost: number;
  closingStockQuantity: number;
  closingStockValue: number;
  steps: LotConsumptionStep[];
  algorithmTrace: string[];
}

export interface ValuationComparison {
  itemId: number;
  itemName: string;
  evaluatedIssueQuantity: number;
  fifoResult: ValuationResult;
  lifoResult: ValuationResult;
  issueCostDifference: number;
  closingValueDifference: number;
}

export interface DashboardSummary {
  totalItems: number;
  totalAvailableStock: number;
  totalPurchaseLots: number;
  totalStockIssues: number;
  fifoClosingStockValue: number;
  lifoClosingStockValue: number;
  itemDistribution: Array<{
    itemId: number;
    itemName: string;
    category: string;
    availableQuantity: number;
  }>;
  itemValuations: Array<{
    itemId: number;
    itemName: string;
    fifoValue: number;
    lifoValue: number;
  }>;
  recentPurchases: PurchaseLot[];
  recentIssues: StockIssue[];
  lowStockAlerts: Item[];
}

export interface TransactionRecord {
  transactionId: string;
  referenceId: number;
  itemId: number;
  itemName: string;
  transactionType: 'PURCHASE' | 'ISSUE';
  transactionDate: string;
  quantity: number;
  method: 'N/A' | 'FIFO' | 'LIFO';
  totalCost: number;
}
