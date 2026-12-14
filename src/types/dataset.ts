export const DATASET_CSV_HEADERS = [
  "customer_id",
  "session_id",
  "session_duration",
  "products_viewed",
  "search_count",
  "cart_value",
  "cart_items",
  "payment_failures",
  "delivery_charge",
  "checkout_attempts",
  "product_comparisons",
  "delivery_page_views",
  "checkout_duration",
  "customer_feedback",
] as const;

export const REQUIRED_DATASET_HEADERS = [
  "customer_id",
  "session_id",
] as const;

export const OPTIONAL_NUMERIC_HEADERS = [
  "session_duration",
  "products_viewed",
  "search_count",
  "cart_value",
  "cart_items",
  "payment_failures",
  "delivery_charge",
  "checkout_attempts",
  "product_comparisons",
  "delivery_page_views",
  "checkout_duration",
] as const;

export const MAX_CSV_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_DATASET_RECORDS = 1250;

export type DatasetHeader = (typeof DATASET_CSV_HEADERS)[number];
export type OptionalNumericHeader =
  (typeof OPTIONAL_NUMERIC_HEADERS)[number];

export interface RawCustomerJourneyRow {
  customer_id?: unknown;
  session_id?: unknown;
  session_duration?: unknown;
  products_viewed?: unknown;
  search_count?: unknown;
  cart_value?: unknown;
  cart_items?: unknown;
  payment_failures?: unknown;
  delivery_charge?: unknown;
  checkout_attempts?: unknown;
  product_comparisons?: unknown;
  delivery_page_views?: unknown;
  checkout_duration?: unknown;
  customer_feedback?: unknown;
  [key: string]: unknown;
}

export interface CustomerJourneyRecord {
  customer_id: string;
  session_id: string;
  session_duration: number | null;
  products_viewed: number | null;
  search_count: number | null;
  cart_value: number | null;
  cart_items: number | null;
  payment_failures: number | null;
  delivery_charge: number | null;
  checkout_attempts: number | null;
  product_comparisons: number | null;
  delivery_page_views: number | null;
  checkout_duration: number | null;
  customer_feedback: string | null;
}

export interface RowValidationError {
  row: number;
  field?: string;
  message: string;
}

export type DatasetSource = "csv" | "sample" | "synthetic";

export type DatasetLoadStatus =
  | "idle"
  | "loading"
  | "ready"
  | "error";

export type SyntheticDatasetSize = 100 | 500 | 1000 | 1250;

export interface DatasetMetadata {
  fileName: string;
  fileSize: number;
  source: DatasetSource;
  isDemonstrationData: boolean;
  totalRows: number;
  validRecords: number;
  uniqueCustomers: number;
  errorCount: number;
  missingOptionalColumns: DatasetHeader[];
  validationStatus: "valid" | "partial" | "invalid";
  loadedAt: string;
}

export interface CSVValidationResult {
  isValid: boolean;
  records: CustomerJourneyRecord[];
  errors: RowValidationError[];
  fatalError?: string;
  metadata: DatasetMetadata;
}
