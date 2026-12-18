import { z } from "zod";
import {
  DATA_SUFFICIENCY_LEVELS,
  FRICTION_CATEGORIES,
  FRICTION_SEVERITIES,
} from "@/types/friction";
import type { SanitizedSessionInput } from "@/types/ai";
import {
  DATASET_CSV_HEADERS,
  MAX_CSV_FILE_SIZE_BYTES,
  MAX_DATASET_RECORDS,
  OPTIONAL_NUMERIC_HEADERS,
  REQUIRED_DATASET_HEADERS,
  type CustomerJourneyRecord,
  type DatasetHeader,
  type OptionalNumericHeader,
  type RawCustomerJourneyRow,
  type RowValidationError,
} from "@/types/dataset";

const nonEmptyIdSchema = z
  .string()
  .trim()
  .min(1, "Value is required");

const nonNegativeNumberSchema = z
  .number()
  .finite("Must be a finite number")
  .nonnegative("Must be 0 or greater");

export const customerJourneyRecordSchema = z.object({
  customer_id: nonEmptyIdSchema,
  session_id: nonEmptyIdSchema,
  session_duration: nonNegativeNumberSchema.nullable(),
  products_viewed: nonNegativeNumberSchema.nullable(),
  search_count: nonNegativeNumberSchema.nullable(),
  cart_value: nonNegativeNumberSchema.nullable(),
  cart_items: nonNegativeNumberSchema.nullable(),
  payment_failures: nonNegativeNumberSchema.nullable(),
  delivery_charge: nonNegativeNumberSchema.nullable(),
  checkout_attempts: nonNegativeNumberSchema.nullable(),
  product_comparisons: nonNegativeNumberSchema.nullable(),
  delivery_page_views: nonNegativeNumberSchema.nullable(),
  checkout_duration: nonNegativeNumberSchema.nullable(),
  customer_feedback: z.string().trim().min(1).nullable(),
});

export function validateCSVFileMeta(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const isCsvExtension = lowerName.endsWith(".csv");
  const validMimeTypes = [
    "",
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",
    "text/plain",
  ];

  if (!isCsvExtension && !validMimeTypes.includes(file.type)) {
    return `Invalid file type "${file.type || file.name}". Please upload a .csv file.`;
  }

  if (!isCsvExtension) {
    return `Invalid file "${file.name}". Only .csv files are supported.`;
  }

  if (file.size === 0) {
    return "The selected CSV file is empty (0 bytes).";
  }

  if (file.size > MAX_CSV_FILE_SIZE_BYTES) {
    return "File exceeds the 5 MB maximum upload limit.";
  }

  return null;
}

export function validateHeaders(headers: string[]): {
  isValid: boolean;
  missingRequired: string[];
  missingOptional: DatasetHeader[];
  error?: string;
} {
  const normalizedSet = new Set(
    headers.map((header) => header.trim().toLowerCase())
  );

  const missingRequired = REQUIRED_DATASET_HEADERS.filter(
    (requiredHeader) => !normalizedSet.has(requiredHeader)
  );

  const behavioralHeadersPresent = DATASET_CSV_HEADERS.filter(
    (header) =>
      header !== "customer_id" &&
      header !== "session_id" &&
      normalizedSet.has(header)
  );

  const missingOptional = DATASET_CSV_HEADERS.filter(
    (header) => !normalizedSet.has(header)
  );

  if (missingRequired.length > 0) {
    return {
      isValid: false,
      missingRequired: [...missingRequired],
      missingOptional,
      error: `Missing required CSV header(s): ${missingRequired.join(", ")}.`,
    };
  }

  if (behavioralHeadersPresent.length === 0) {
    return {
      isValid: false,
      missingRequired: [],
      missingOptional,
      error:
        "Missing behavioral signal headers. Include at least one behavioral column such as cart_value, payment_failures, delivery_charge, or checkout_attempts.",
    };
  }

  return {
    isValid: true,
    missingRequired: [],
    missingOptional,
  };
}

function parseOptionalNumericCell(
  rawValue: unknown,
  field: OptionalNumericHeader,
  rowNumber: number
): { value: number | null; error?: RowValidationError } {
  if (rawValue === undefined || rawValue === null) {
    return { value: null };
  }

  if (typeof rawValue === "number") {
    const parsed = nonNegativeNumberSchema.safeParse(rawValue);
    if (!parsed.success) {
      return {
        value: null,
        error: {
          row: rowNumber,
          field,
          message: `Row ${rowNumber}: "${field}" cannot be negative or invalid (received "${rawValue}").`,
        },
      };
    }
    return { value: parsed.data };
  }

  const text = String(rawValue).trim();
  if (
    text === "" ||
    text.toLowerCase() === "unknown" ||
    text.toLowerCase() === "null" ||
    text.toLowerCase() === "n/a"
  ) {
    return { value: null };
  }

  const numericValue = Number(text);
  const parsed = nonNegativeNumberSchema.safeParse(numericValue);

  if (Number.isNaN(numericValue) || !parsed.success) {
    return {
      value: null,
      error: {
        row: rowNumber,
        field,
        message: `Row ${rowNumber}: "${field}" must be a non-negative number (received "${text}").`,
      },
    };
  }

  return { value: parsed.data };
}

function isCompletelyEmptyRow(row: RawCustomerJourneyRow): boolean {
  const values = Object.values(row);
  if (values.length === 0) return true;

  return values.every(
    (value) =>
      value === undefined ||
      value === null ||
      String(value).trim() === ""
  );
}

export function validateAndNormalizeRows(
  rows: RawCustomerJourneyRow[],
  availableHeaders: string[]
): {
  records: CustomerJourneyRecord[];
  errors: RowValidationError[];
  fatalError?: string;
} {
  if (rows.length === 0) {
    return {
      records: [],
      errors: [],
      fatalError:
        "The CSV file contains headers but no customer journey records.",
    };
  }

  if (rows.length > MAX_DATASET_RECORDS) {
    return {
      records: [],
      errors: [],
      fatalError: `Dataset contains ${rows.length.toLocaleString()} records, exceeding the ${MAX_DATASET_RECORDS.toLocaleString()}-record limit.`,
    };
  }

  const headerSet = new Set(
    availableHeaders.map((header) => header.trim().toLowerCase())
  );

  const records: CustomerJourneyRecord[] = [];
  const errors: RowValidationError[] = [];
  const seenSessions = new Map<string, number>();

  rows.forEach((rawRow, index) => {
    const rowNumber = index + 2; // 1-based line number accounting for header row

    if (isCompletelyEmptyRow(rawRow)) {
      errors.push({
        row: rowNumber,
        message: `Row ${rowNumber}: Empty record encountered.`,
      });
      return;
    }

    const rowErrors: RowValidationError[] = [];

    const customerIdResult = nonEmptyIdSchema.safeParse(
      rawRow.customer_id === undefined || rawRow.customer_id === null
        ? ""
        : String(rawRow.customer_id)
    );

    if (!customerIdResult.success) {
      rowErrors.push({
        row: rowNumber,
        field: "customer_id",
        message: `Row ${rowNumber}: "customer_id" is required.`,
      });
    }

    const sessionIdResult = nonEmptyIdSchema.safeParse(
      rawRow.session_id === undefined || rawRow.session_id === null
        ? ""
        : String(rawRow.session_id)
    );

    if (!sessionIdResult.success) {
      rowErrors.push({
        row: rowNumber,
        field: "session_id",
        message: `Row ${rowNumber}: "session_id" is required.`,
      });
    } else {
      const normalizedSession = sessionIdResult.data;
      const firstSeenRow = seenSessions.get(normalizedSession);
      if (firstSeenRow !== undefined) {
        rowErrors.push({
          row: rowNumber,
          field: "session_id",
          message: `Row ${rowNumber}: Duplicate session_id "${normalizedSession}" (already used at row ${firstSeenRow}).`,
        });
      } else {
        seenSessions.set(normalizedSession, rowNumber);
      }
    }

    const numericValues: Record<
      OptionalNumericHeader,
      number | null
    > = {
      session_duration: null,
      products_viewed: null,
      search_count: null,
      cart_value: null,
      cart_items: null,
      payment_failures: null,
      delivery_charge: null,
      checkout_attempts: null,
      product_comparisons: null,
      delivery_page_views: null,
      checkout_duration: null,
    };

    for (const field of OPTIONAL_NUMERIC_HEADERS) {
      if (!headerSet.has(field)) {
        numericValues[field] = null;
        continue;
      }

      const parsedCell = parseOptionalNumericCell(
        rawRow[field],
        field,
        rowNumber
      );

      if (parsedCell.error) {
        rowErrors.push(parsedCell.error);
      } else {
        numericValues[field] = parsedCell.value;
      }
    }

    const rawFeedback = rawRow.customer_feedback;
    const customerFeedback =
      headerSet.has("customer_feedback") &&
      rawFeedback !== undefined &&
      rawFeedback !== null &&
      String(rawFeedback).trim() !== ""
        ? String(rawFeedback).trim()
        : null;

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    const candidate: CustomerJourneyRecord = {
      customer_id: customerIdResult.data!,
      session_id: sessionIdResult.data!,
      ...numericValues,
      customer_feedback: customerFeedback,
    };

    const validatedRecord =
      customerJourneyRecordSchema.safeParse(candidate);

    if (!validatedRecord.success) {
      errors.push({
        row: rowNumber,
        message: `Row ${rowNumber}: Record failed schema validation.`,
      });
      return;
    }

    records.push(validatedRecord.data);
  });

  return {
    records,
    errors,
  };
}

const EMAIL_PATTERN =
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_PATTERN =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?){1,2}\d{3,5}/g;

export function redactPII(text: string | null): string | null {
  if (!text) return null;

  const cleaned = text
    .replace(EMAIL_PATTERN, "[redacted-email]")
    .replace(PHONE_PATTERN, (match) => {
      const digits = match.replace(/\D/g, "");
      return digits.length >= 7 ? "[redacted-phone]" : match;
    })
    .trim();

  return cleaned || null;
}

export function sanitizeRecordsForAI(
  records: CustomerJourneyRecord[]
): SanitizedSessionInput[] {
  return records.map((record) => ({
    session_id: record.session_id,
    session_duration: record.session_duration,
    products_viewed: record.products_viewed,
    search_count: record.search_count,
    cart_value: record.cart_value,
    cart_items: record.cart_items,
    payment_failures: record.payment_failures,
    delivery_charge: record.delivery_charge,
    checkout_attempts: record.checkout_attempts,
    product_comparisons: record.product_comparisons,
    delivery_page_views: record.delivery_page_views,
    checkout_duration: record.checkout_duration,
    customer_feedback: redactPII(record.customer_feedback),
  }));
}

export const sanitizedSessionInputSchema = z
  .object({
    session_id: nonEmptyIdSchema,
    session_duration: nonNegativeNumberSchema.nullable(),
    products_viewed: nonNegativeNumberSchema.nullable(),
    search_count: nonNegativeNumberSchema.nullable(),
    cart_value: nonNegativeNumberSchema.nullable(),
    cart_items: nonNegativeNumberSchema.nullable(),
    payment_failures: nonNegativeNumberSchema.nullable(),
    delivery_charge: nonNegativeNumberSchema.nullable(),
    checkout_attempts: nonNegativeNumberSchema.nullable(),
    product_comparisons: nonNegativeNumberSchema.nullable(),
    delivery_page_views: nonNegativeNumberSchema.nullable(),
    checkout_duration: nonNegativeNumberSchema.nullable(),
    customer_feedback: z.string().max(1000).nullable(),
  })
  .strict();

export const analyzeRequestSchema = z.object({
  records: z.array(sanitizedSessionInputSchema).min(1).max(50),
});

export const frictionCategorySchema = z.enum(FRICTION_CATEGORIES);
export const frictionSeveritySchema = z.enum(FRICTION_SEVERITIES);
export const dataSufficiencySchema = z.enum(DATA_SUFFICIENCY_LEVELS);

export const detectedFrictionPointSchema = z.object({
  category: frictionCategorySchema,
  severity: frictionSeveritySchema,
});

export const aiSessionAnalysisSchema = z.object({
  sessionId: z.string().trim().min(1),
  riskScore: z.number().min(0).max(100),
  primaryFriction: frictionCategorySchema,
  frictionPoints: z.array(frictionCategorySchema).min(1),
  frictionDetails: z
    .array(detectedFrictionPointSchema)
    .optional()
    .default([]),
  evidence: z.array(z.string().trim().min(1)),
  rootCause: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
  dataSufficiency: dataSufficiencySchema
    .optional()
    .default("Sufficient"),
  recoverySuggestions: z.array(z.string().trim().min(1)).min(1),
});

export const aiBatchResponseSchema = z.array(
  aiSessionAnalysisSchema
);

export const summaryRequestSchema = z.object({
  totalCustomers: z.number().int().nonnegative(),
  averageRisk: z.number().min(0).max(100),
  highRiskCustomers: z.number().int().nonnegative(),
  recoveryCandidates: z.number().int().nonnegative(),
  riskDistribution: z.array(
    z.object({
      name: z.enum([
        "Low",
        "Medium",
        "High",
        "Critical",
        "Insufficient Data",
      ]),
      value: z.number().int().nonnegative(),
      color: z.string(),
    })
  ),
  frictionPoints: z.array(
    z.object({
      name: z.string(),
      count: z.number().int().nonnegative(),
    })
  ),
  isIncomplete: z.boolean(),
  processedRecords: z.number().int().nonnegative(),
  expectedRecords: z.number().int().nonnegative(),
  isDemonstrationData: z.boolean(),
});

export const aiSummaryResponseSchema = z.object({
  summary: z.string().trim().min(1),
  keyFindings: z.array(z.string().trim().min(1)),
  rootCauses: z.array(z.string().trim().min(1)),
  recommendations: z.array(z.string().trim().min(1)),
  businessImprovements: z.array(z.string().trim().min(1)),
  shortTermActions: z
    .array(z.string().trim().min(1))
    .optional()
    .default([]),
  longTermImprovements: z
    .array(z.string().trim().min(1))
    .optional()
    .default([]),
  operationalRecommendations: z
    .array(z.string().trim().min(1))
    .optional()
    .default([]),
});

export const mlPredictionInputSchema = z
  .object({
    session_id: nonEmptyIdSchema,
    session_duration: nonNegativeNumberSchema.nullable(),
    products_viewed: nonNegativeNumberSchema.nullable(),
    search_count: nonNegativeNumberSchema.nullable(),
    cart_value: nonNegativeNumberSchema.nullable(),
    cart_items: nonNegativeNumberSchema.nullable(),
    payment_failures: nonNegativeNumberSchema.nullable(),
    delivery_charge: nonNegativeNumberSchema.nullable(),
    checkout_attempts: nonNegativeNumberSchema.nullable(),
    product_comparisons: nonNegativeNumberSchema.nullable(),
    delivery_page_views: nonNegativeNumberSchema.nullable(),
    checkout_duration: nonNegativeNumberSchema.nullable(),
  })
  .strict();

export const predictRequestSchema = z.object({
  records: z.array(mlPredictionInputSchema).min(1).max(1250),
});
