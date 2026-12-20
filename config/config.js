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
