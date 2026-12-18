"""
Generates a synthetic 5,000-session labeled customer journey dataset for
offline supervised abandonment model training.

IMPORTANT:
All labels (`abandoned`: 0 or 1) are simulated using a probabilistic behavioral
model with overlapping distributions and random noise. They are NOT observed
real-world customer outcomes.
"""

from pathlib import Path
import numpy as np
import pandas as pd

RANDOM_SEED = 42
TOTAL_SESSIONS = 5000
UNIQUE_CUSTOMERS = 2700

OUTPUT_PATH = Path(__file__).parent / "datasets" / "customer_journeys_labeled.csv"


def sigmoid(x: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(x, -20.0, 20.0)))


def generate_dataset() -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_SEED)

    # Assign sessions to 2,700 unique customers so some customers have multiple sessions
    customer_indices = rng.integers(1, UNIQUE_CUSTOMERS + 1, size=TOTAL_SESSIONS)
    customer_ids = [f"CUS-{1000 + idx}" for idx in customer_indices]
    session_ids = [f"S{idx + 1:05d}" for idx in range(TOTAL_SESSIONS)]

    # Latent customer journey archetypes with overlapping distributions
    archetype_probs = [0.15, 0.14, 0.14, 0.13, 0.10, 0.34]
    archetypes = rng.choice(
        [
            "payment_friction",
            "delivery_friction",
            "checkout_friction",
            "product_confusion",
            "navigation_friction",
            "smooth_journey",
        ],
        size=TOTAL_SESSIONS,
        p=archetype_probs,
    )

    session_duration = np.zeros(TOTAL_SESSIONS)
    products_viewed = np.zeros(TOTAL_SESSIONS)
    search_count = np.zeros(TOTAL_SESSIONS)
    cart_value = np.zeros(TOTAL_SESSIONS)
    cart_items = np.zeros(TOTAL_SESSIONS)
    payment_failures = np.zeros(TOTAL_SESSIONS)
    delivery_charge = np.zeros(TOTAL_SESSIONS)
    checkout_attempts = np.zeros(TOTAL_SESSIONS)
    product_comparisons = np.zeros(TOTAL_SESSIONS)
    delivery_page_views = np.zeros(TOTAL_SESSIONS)
    checkout_duration = np.zeros(TOTAL_SESSIONS)
    customer_feedback: list[str] = []

    feedback_map = {
        "payment_friction": [
            "Payment failed repeatedly",
            "Card declined during checkout",
            "Unable to complete payment",
        ],
        "delivery_friction": [
            "Delivery charges too high",
            "Delivery date is unclear",
            "Shipping fee added too late",
        ],
        "checkout_friction": [
            "Checkout is complicated",
            "Form validation kept resetting",
            "Too many checkout steps",
        ],
        "product_confusion": [
            "Unable to choose product",
            "Product specifications are unclear",
            "Hard to compare item variants",
        ],
        "navigation_friction": [
            "Recommendations are irrelevant",
            "Could not find matching items",
            "Search results were not helpful",
        ],
        "smooth_journey": [
            "Good experience",
            "Smooth checkout",
            "Fast and clear order flow",
        ],
    }

    for i, kind in enumerate(archetypes):
        if kind == "payment_friction":
            session_duration[i] = rng.normal(430, 110)
            products_viewed[i] = rng.integers(4, 12)
            search_count[i] = rng.integers(1, 6)
            cart_value[i] = rng.uniform(1200, 9500)
            cart_items[i] = rng.integers(1, 5)
            payment_failures[i] = rng.choice([1, 2, 3, 4], p=[0.25, 0.35, 0.25, 0.15])
            delivery_charge[i] = rng.uniform(0, 140)
            checkout_attempts[i] = rng.integers(2, 6)
            product_comparisons[i] = rng.integers(0, 4)
            delivery_page_views[i] = rng.integers(0, 3)
            checkout_duration[i] = rng.normal(230, 65)
        elif kind == "delivery_friction":
            session_duration[i] = rng.normal(340, 95)
            products_viewed[i] = rng.integers(3, 10)
            search_count[i] = rng.integers(1, 5)
            cart_value[i] = rng.uniform(700, 4200)
            cart_items[i] = rng.integers(1, 4)
            payment_failures[i] = rng.choice([0, 1], p=[0.85, 0.15])
            delivery_charge[i] = rng.uniform(150, 450)
            checkout_attempts[i] = rng.integers(1, 3)
            product_comparisons[i] = rng.integers(0, 3)
            delivery_page_views[i] = rng.integers(3, 8)
            checkout_duration[i] = rng.normal(160, 50)
        elif kind == "checkout_friction":
            session_duration[i] = rng.normal(520, 130)
            products_viewed[i] = rng.integers(4, 11)
            search_count[i] = rng.integers(1, 5)
            cart_value[i] = rng.uniform(1000, 6800)
            cart_items[i] = rng.integers(1, 5)
            payment_failures[i] = rng.choice([0, 1], p=[0.7, 0.3])
            delivery_charge[i] = rng.uniform(40, 150)
            checkout_attempts[i] = rng.integers(3, 7)
            product_comparisons[i] = rng.integers(1, 4)
            delivery_page_views[i] = rng.integers(1, 4)
            checkout_duration[i] = rng.normal(275, 70)
        elif kind == "product_confusion":
            session_duration[i] = rng.normal(640, 140)
            products_viewed[i] = rng.integers(9, 22)
            search_count[i] = rng.integers(4, 11)
            cart_value[i] = rng.uniform(1400, 6000)
            cart_items[i] = rng.integers(1, 4)
            payment_failures[i] = 0
            delivery_charge[i] = rng.uniform(0, 110)
            checkout_attempts[i] = rng.integers(1, 3)
            product_comparisons[i] = rng.integers(5, 13)
            delivery_page_views[i] = rng.integers(0, 3)
            checkout_duration[i] = rng.normal(125, 45)
        elif kind == "navigation_friction":
            session_duration[i] = rng.normal(540, 140)
            products_viewed[i] = rng.integers(10, 24)
            search_count[i] = rng.integers(6, 16)
            cart_value[i] = rng.uniform(800, 4000)
            cart_items[i] = rng.integers(1, 3)
            payment_failures[i] = 0
            delivery_charge[i] = rng.uniform(0, 100)
            checkout_attempts[i] = rng.integers(1, 2)
            product_comparisons[i] = rng.integers(2, 8)
            delivery_page_views[i] = rng.integers(0, 2)
            checkout_duration[i] = rng.normal(95, 35)
        else:
            session_duration[i] = rng.normal(220, 80)
            products_viewed[i] = rng.integers(2, 7)
            search_count[i] = rng.integers(0, 4)
            cart_value[i] = rng.uniform(500, 8500)
            cart_items[i] = rng.integers(1, 5)
            payment_failures[i] = rng.choice([0, 1], p=[0.93, 0.07])
            delivery_charge[i] = rng.uniform(0, 80)
            checkout_attempts[i] = rng.choice([1, 2], p=[0.85, 0.15])
            product_comparisons[i] = rng.integers(0, 3)
            delivery_page_views[i] = rng.integers(0, 2)
            checkout_duration[i] = rng.normal(65, 25)

        customer_feedback.append(str(rng.choice(feedback_map[kind])))

    # Clamp realistic non-negative ranges
    session_duration = np.clip(np.round(session_duration), 30, 1800)
    products_viewed = np.clip(np.round(products_viewed), 1, 35)
    search_count = np.clip(np.round(search_count), 0, 25)
    cart_value = np.clip(np.round(cart_value), 100, 20000)
    cart_items = np.clip(np.round(cart_items), 1, 12)
    payment_failures = np.clip(np.round(payment_failures), 0, 6)
    delivery_charge = np.clip(np.round(delivery_charge), 0, 600)
    checkout_attempts = np.clip(np.round(checkout_attempts), 1, 8)
    product_comparisons = np.clip(np.round(product_comparisons), 0, 18)
    delivery_page_views = np.clip(np.round(delivery_page_views), 0, 12)
    checkout_duration = np.clip(np.round(checkout_duration), 15, 600)

    # Probabilistic outcome model with noise & overlapping behavior
    noise = rng.normal(0.0, 0.95, size=TOTAL_SESSIONS)
    logits = (
        -1.65
        + 0.72 * payment_failures
        + 0.34 * (checkout_attempts - 1)
        + 0.0055 * (checkout_duration - 100)
        + 0.0038 * np.maximum(0, delivery_charge - 90)
        + 0.12 * delivery_page_views
        + 0.08 * product_comparisons
        + 0.05 * search_count
        - 0.00004 * cart_value
        + noise
    )
    abandon_prob = sigmoid(logits)
    abandoned = (rng.random(TOTAL_SESSIONS) < abandon_prob).astype(int)

    df = pd.DataFrame(
        {
            "customer_id": customer_ids,
            "session_id": session_ids,
            "session_duration": session_duration,
            "products_viewed": products_viewed,
            "search_count": search_count,
            "cart_value": cart_value,
            "cart_items": cart_items,
            "payment_failures": payment_failures,
            "delivery_charge": delivery_charge,
            "checkout_attempts": checkout_attempts,
            "product_comparisons": product_comparisons,
            "delivery_page_views": delivery_page_views,
            "checkout_duration": checkout_duration,
            "customer_feedback": customer_feedback,
            "abandoned": abandoned,
        }
    )

    # Introduce ~3% missingness in optional behavioral signals to exercise SimpleImputer
    optional_cols = [
        "session_duration",
        "search_count",
        "delivery_charge",
        "product_comparisons",
        "delivery_page_views",
        "checkout_duration",
    ]
    for col in optional_cols:
        mask = rng.random(TOTAL_SESSIONS) < 0.03
        df.loc[mask, col] = np.nan

    return df


def main() -> None:
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    df = generate_dataset()
    df.to_csv(OUTPUT_PATH, index=False)
    print(
        f"Generated {len(df)} synthetic sessions across "
        f"{df['customer_id'].nunique()} unique customers -> {OUTPUT_PATH}"
    )
    print(f"Simulated abandonment rate: {df['abandoned'].mean():.4f}")


if __name__ == "__main__":
    main()
