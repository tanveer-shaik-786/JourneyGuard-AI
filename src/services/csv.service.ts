import Papa from "papaparse";
import {
  DATASET_CSV_HEADERS,
  type CSVValidationResult,
  type CustomerJourneyRecord,
  type DatasetMetadata,
  type DatasetSource,
  type RawCustomerJourneyRow,
} from "@/types/dataset";
import {
  validateAndNormalizeRows,
  validateCSVFileMeta,
  validateHeaders,
} from "@/lib/validation";

interface ParseCSVOptions {
  fileName: string;
  fileSize: number;
  source: DatasetSource;
}

export function validateCSV(
  csvText: string,
  options: ParseCSVOptions
): CSVValidationResult {
  const loadedAt = new Date().toISOString();
  const isDemonstrationData = options.source !== "csv";

  if (!csvText.trim()) {
    const emptyMetadata: DatasetMetadata = {
      fileName: options.fileName,
      fileSize: options.fileSize,
      source: options.source,
      isDemonstrationData,
      totalRows: 0,
      validRecords: 0,
      uniqueCustomers: 0,
      errorCount: 0,
      missingOptionalColumns: [...DATASET_CSV_HEADERS],
      validationStatus: "invalid",
      loadedAt,
    };

    return {
      isValid: false,
      records: [],
      errors: [],
      fatalError: "The CSV file is empty and contains no headers or records.",
      metadata: emptyMetadata,
    };
  }

  const parsed = Papa.parse<RawCustomerJourneyRow>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) =>
      header.trim().replace(/^\uFEFF/, "").toLowerCase(),
  });

  const headers = parsed.meta.fields ?? [];
  const headerValidation = validateHeaders(headers);

  if (!headerValidation.isValid) {
    const invalidMetadata: DatasetMetadata = {
      fileName: options.fileName,
      fileSize: options.fileSize,
      source: options.source,
      isDemonstrationData,
      totalRows: parsed.data.length,
      validRecords: 0,
      uniqueCustomers: 0,
      errorCount: 0,
      missingOptionalColumns: headerValidation.missingOptional,
      validationStatus: "invalid",
      loadedAt,
    };

    return {
      isValid: false,
      records: [],
      errors: [],
      fatalError: headerValidation.error,
      metadata: invalidMetadata,
    };
  }

  const rowResult = validateAndNormalizeRows(parsed.data, headers);

  if (rowResult.fatalError) {
    const fatalMetadata: DatasetMetadata = {
      fileName: options.fileName,
      fileSize: options.fileSize,
      source: options.source,
      isDemonstrationData,
      totalRows: parsed.data.length,
      validRecords: 0,
      uniqueCustomers: 0,
      errorCount: 0,
      missingOptionalColumns: headerValidation.missingOptional,
      validationStatus: "invalid",
      loadedAt,
    };

    return {
      isValid: false,
      records: [],
      errors: [],
      fatalError: rowResult.fatalError,
      metadata: fatalMetadata,
    };
  }

  const uniqueCustomers = new Set(
    rowResult.records.map((record) => record.customer_id)
  ).size;

  const hasValidRecords = rowResult.records.length > 0;
  const validationStatus: DatasetMetadata["validationStatus"] = !hasValidRecords
    ? "invalid"
    : rowResult.errors.length > 0
      ? "partial"
      : "valid";

  const metadata: DatasetMetadata = {
    fileName: options.fileName,
    fileSize: options.fileSize,
    source: options.source,
    isDemonstrationData,
    totalRows: parsed.data.length,
    validRecords: rowResult.records.length,
    uniqueCustomers,
    errorCount: rowResult.errors.length,
    missingOptionalColumns: headerValidation.missingOptional,
    validationStatus,
    loadedAt,
  };

  return {
    isValid: hasValidRecords,
    records: rowResult.records,
    errors: rowResult.errors,
    fatalError: hasValidRecords
      ? undefined
      : "No valid customer journey records found after validation.",
    metadata,
  };
}

export async function parseCSV(
  file: File
): Promise<CSVValidationResult> {
  const fileMetaError = validateCSVFileMeta(file);

  if (fileMetaError) {
    return {
      isValid: false,
      records: [],
      errors: [],
      fatalError: fileMetaError,
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        source: "csv",
        isDemonstrationData: false,
        totalRows: 0,
        validRecords: 0,
        uniqueCustomers: 0,
        errorCount: 0,
        missingOptionalColumns: [...DATASET_CSV_HEADERS],
        validationStatus: "invalid",
        loadedAt: new Date().toISOString(),
      },
    };
  }

  const content = await file.text();

  return validateCSV(content, {
    fileName: file.name,
    fileSize: file.size,
    source: "csv",
  });
}

export function exportCSV(records: CustomerJourneyRecord[]): string {
  const serializableRows = records.map((record) => ({
    customer_id: record.customer_id,
    session_id: record.session_id,
    session_duration: record.session_duration ?? "",
    products_viewed: record.products_viewed ?? "",
    search_count: record.search_count ?? "",
    cart_value: record.cart_value ?? "",
    cart_items: record.cart_items ?? "",
    payment_failures: record.payment_failures ?? "",
    delivery_charge: record.delivery_charge ?? "",
    checkout_attempts: record.checkout_attempts ?? "",
    product_comparisons: record.product_comparisons ?? "",
    delivery_page_views: record.delivery_page_views ?? "",
    checkout_duration: record.checkout_duration ?? "",
    customer_feedback: record.customer_feedback ?? "",
  }));

  return Papa.unparse(serializableRows, {
    columns: [...DATASET_CSV_HEADERS],
  });
}
