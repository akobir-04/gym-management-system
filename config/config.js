export const API_CONFIG = {
  BASE_URL: "./api",
  ENDPOINTS: {
    AUTH: "/auth.php",
    MEMBERS: "/members.php",
    CLASSES: "/classes.php",
    BOOKINGS: "/bookings.php",
    ATTENDANCE: "/attendance.php",
    TRAINERS: "/trainers.php",
    PAYMENTS: "/payments.php",
    EQUIPMENT: "/equipment.php",
    WORKOUTS: "/workouts.php",
    ANNOUNCEMENTS: "/announcements.php"
  },
  EXTERNAL: {
    // Public documented Wger Workout Manager REST API (https://wger.de/api/v2/schema/swagger-ui/)
    WGER_EXERCISES: "https://wger.de/api/v2/exerciseinfo/?language=2&limit=12"
  },
  DEFAULT_HEADERS: {
    "Content-Type": "application/json",
    "Accept": "application/json"
  }
};

export const MEMBERSHIP_PLANS = {
  Basic: {
    name: "Basic",
    price: 29,
    tagline: "Essential Gym Floor Access",
    perks: [
      "Full access to Cardio Zone, Free Weights & Strength Machines",
      "Locker room, showers & complimentary Wi-Fi",
      "Digital Gym Pass & Personal Workout PR Log",
      "Standard access hours (07:00 – 21:00)"
    ]
  },
  Pro: {
    name: "Pro",
    price: 49,
    tagline: "Most Popular — Unlimited Group Classes",
    badge: "POPULAR",
    perks: [
      "Everything included in Basic",
      "Unlimited Group Classes (Strength, Cardio, Mobility & Combat)",
      "24/7 keycard gym access",
      "1 monthly body-composition & fitness check with a coach"
    ]
  },
  VIP: {
    name: "VIP",
    price: 79,
    tagline: "All-Inclusive Coaching & Recovery",
    badge: "ALL-ACCESS",
    perks: [
      "Everything included in Pro",
      "4 private 1-on-1 Personal Training sessions / month",
      "Priority class booking & 2 free guest passes / month",
      "Sauna, recovery lounge & personalized nutrition plan"
    ]
  }
};
