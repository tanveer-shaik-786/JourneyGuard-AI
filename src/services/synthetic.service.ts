import type {
  CustomerJourneyRecord,
  DatasetMetadata,
  SyntheticDatasetSize,
} from "@/types/dataset";
import { DATASET_CSV_HEADERS } from "@/types/dataset";
import { exportCSV } from "@/services/csv.service";

interface BehaviorPattern {
  weight: number;
  sessionDuration: [number, number];
  productsViewed: [number, number];
  searchCount: [number, number];
  cartValue: [number, number];
  cartItems: [number, number];
  paymentFailures: [number, number];
  deliveryCharge: [number, number];
  checkoutAttempts: [number, number];
  productComparisons: [number, number];
  deliveryPageViews: [number, number];
  checkoutDuration: [number, number];
  feedbacks: string[];
}

const BEHAVIOR_PATTERNS: BehaviorPattern[] = [
  // Payment failures
  {
    weight: 0.14,
    sessionDuration: [360, 620],
    productsViewed: [5, 11],
    searchCount: [2, 6],
    cartValue: [2200, 9500],
    cartItems: [2, 5],
    paymentFailures: [2, 4],
    deliveryCharge: [40, 120],
    checkoutAttempts: [3, 5],
    productComparisons: [1, 3],
    deliveryPageViews: [1, 2],
    checkoutDuration: [190, 340],
    feedbacks: [
      "Payment failed repeatedly",
      "Unable to complete payment",
      "Card authorization timed out at checkout",
    ],
  },
  // Expensive delivery / delivery clarity
  {
    weight: 0.14,
    sessionDuration: [260, 480],
    productsViewed: [4, 9],
    searchCount: [1, 4],
    cartValue: [900, 3200],
    cartItems: [1, 3],
    paymentFailures: [0, 0],
    deliveryCharge: [220, 450],
    checkoutAttempts: [1, 2],
    productComparisons: [1, 2],
    deliveryPageViews: [4, 8],
    checkoutDuration: [120, 220],
    feedbacks: [
      "Delivery charges too high",
      "Shipping fee is unexpected at checkout",
      "Delivery date is unclear",
    ],
  },
  // Product confusion
  {
    weight: 0.12,
    sessionDuration: [580, 960],
    productsViewed: [10, 20],
    searchCount: [5, 12],
    cartValue: [1800, 5600],
    cartItems: [1, 3],
    paymentFailures: [0, 0],
    deliveryCharge: [0, 90],
    checkoutAttempts: [1, 2],
    productComparisons: [6, 12],
    deliveryPageViews: [1, 2],
    checkoutDuration: [70, 140],
    feedbacks: [
      "Unable to choose product",
      "Product specifications are unclear",
      "Hard to tell differences between variants",
    ],
  },
  // Checkout difficulties
  {
    weight: 0.14,
    sessionDuration: [450, 780],
    productsViewed: [5, 10],
    searchCount: [2, 5],
    cartValue: [1500, 6200],
    cartItems: [2, 4],
    paymentFailures: [0, 1],
    deliveryCharge: [50, 120],
    checkoutAttempts: [3, 6],
    productComparisons: [1, 3],
    deliveryPageViews: [2, 4],
    checkoutDuration: [240, 420],
    feedbacks: [
      "Checkout is complicated",
      "Too many steps in checkout form",
      "Coupon and address fields kept resetting",
    ],
  },
  // Irrelevant recommendations
  {
    weight: 0.10,
    sessionDuration: [500, 860],
    productsViewed: [12, 22],
    searchCount: [7, 15],
    cartValue: [1200, 4100],
    cartItems: [1, 2],
    paymentFailures: [0, 0],
    deliveryCharge: [0, 80],
    checkoutAttempts: [1, 1],
    productComparisons: [5, 10],
    deliveryPageViews: [1, 2],
    checkoutDuration: [45, 95],
    feedbacks: [
      "Recommendations are irrelevant",
      "Could not find matching items easily",
      "Search results did not match preferences",
    ],
  },
  // Smooth shopping experience
  {
    weight: 0.36,
    sessionDuration: [140, 320],
    productsViewed: [2, 6],
    searchCount: [1, 3],
    cartValue: [700, 8400],
    cartItems: [1, 4],
    paymentFailures: [0, 0],
    deliveryCharge: [0, 50],
    checkoutAttempts: [1, 1],
    productComparisons: [0, 2],
    deliveryPageViews: [0, 1],
    checkoutDuration: [25, 75],
    feedbacks: [
      "Good experience",
      "Fast and smooth checkout",
      "Everything worked as expected",
    ],
  },
];

function createSeededRandom(seed: number) {
  let state = seed >>> 0;

  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function randomInt(
  rand: () => number,
  [min, max]: [number, number]
): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pickPattern(rand: () => number): BehaviorPattern {
  const roll = rand();
  let cumulative = 0;

  for (const pattern of BEHAVIOR_PATTERNS) {
    cumulative += pattern.weight;
    if (roll < cumulative) {
      return pattern;
    }
  }

  return BEHAVIOR_PATTERNS[BEHAVIOR_PATTERNS.length - 1];
}

export function generateSyntheticData(
  count: SyntheticDatasetSize = 1250,
  seed: number = 42
): {
  records: CustomerJourneyRecord[];
  metadata: DatasetMetadata;
} {
  const rand = createSeededRandom(seed);

  const records: CustomerJourneyRecord[] = Array.from(
    { length: count },
    (_, index) => {
      const pattern = pickPattern(rand);
      const feedback =
        pattern.feedbacks[
          Math.floor(rand() * pattern.feedbacks.length)
        ];

      return {
        customer_id: `CUS-${1001 + index}`,
        session_id: `S${String(index + 1).padStart(4, "0")}`,
        session_duration: randomInt(rand, pattern.sessionDuration),
        products_viewed: randomInt(rand, pattern.productsViewed),
        search_count: randomInt(rand, pattern.searchCount),
        cart_value: randomInt(rand, pattern.cartValue),
        cart_items: randomInt(rand, pattern.cartItems),
        payment_failures: randomInt(rand, pattern.paymentFailures),
        delivery_charge: randomInt(rand, pattern.deliveryCharge),
        checkout_attempts: randomInt(rand, pattern.checkoutAttempts),
        product_comparisons: randomInt(
          rand,
          pattern.productComparisons
        ),
        delivery_page_views: randomInt(
          rand,
          pattern.deliveryPageViews
        ),
        checkout_duration: randomInt(
          rand,
          pattern.checkoutDuration
        ),
        customer_feedback: feedback,
      };
    }
  );

  const csvPreviewSize = new Blob([exportCSV(records)]).size;
  const uniqueCustomers = new Set(
    records.map((record) => record.customer_id)
  ).size;

  const metadata: DatasetMetadata = {
    fileName: `synthetic_customer_journey_${count}.csv`,
    fileSize: csvPreviewSize,
    source: "synthetic",
    isDemonstrationData: true,
    totalRows: count,
    validRecords: count,
    uniqueCustomers,
    errorCount: 0,
    missingOptionalColumns: [],
    validationStatus: "valid",
    loadedAt: new Date().toISOString(),
  };

  // Reference DATASET_CSV_HEADERS to keep schema order explicit
  void DATASET_CSV_HEADERS;

  return {
    records,
    metadata,
  };
}
