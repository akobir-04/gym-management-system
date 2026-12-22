// Centralized Asynchronous API Service (Owned by Student 1)
// Handles GET (list & details), POST, PUT, DELETE using async/await and fetch()

import { API_CONFIG } from "../config/config.js";

/**
 * Generic helper function for sending HTTP requests to our REST API.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  const config = {
    credentials: "same-origin",
    headers: API_CONFIG.DEFAULT_HEADERS,
    ...options
  };

  const response = await fetch(url, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `API Error (${response.status})`);
  }

  return data;
}

// --- Members API Endpoints (Student 1) ---
export const MembersAPI = {
  getAll: (includeDeleted = false) =>
    apiRequest(
      includeDeleted
        ? `${API_CONFIG.ENDPOINTS.MEMBERS}?includeDeleted=1`
        : API_CONFIG.ENDPOINTS.MEMBERS
    ),
  getById: (id) => apiRequest(`${API_CONFIG.ENDPOINTS.MEMBERS}?id=${encodeURIComponent(id)}`),
  create: (memberData) =>
    apiRequest(API_CONFIG.ENDPOINTS.MEMBERS, {
      method: "POST",
      body: JSON.stringify(memberData)
    }),
  update: (id, memberData) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.MEMBERS}?id=${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(memberData)
    }),
  restore: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.MEMBERS}?action=restore&id=${encodeURIComponent(id)}`, {
      method: "PUT"
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.MEMBERS}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Classes API Endpoints (Student 2) ---
export const ClassesAPI = {
  /**
   * Fetch all available gym classes.
   */
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.CLASSES),

  /**
   * Fetch details for a single gym class by ID.
   */
  getById: (id) => {
    const classId = Number(id);
    if (!Number.isInteger(classId) || classId <= 0) {
      return Promise.reject(new Error("Invalid class ID"));
    }
    return apiRequest(`${API_CONFIG.ENDPOINTS.CLASSES}?id=${encodeURIComponent(classId)}`);
  },

  create: (classData) =>
    apiRequest(API_CONFIG.ENDPOINTS.CLASSES, {
      method: "POST",
      body: JSON.stringify(classData)
    }),

  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.CLASSES}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Bookings API Endpoints (Upgrade A: Live Class Enrollment) ---
export const BookingsAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.BOOKINGS),
  getByClass: (classId) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.BOOKINGS}?classId=${encodeURIComponent(classId)}`),
  getByMember: (memberId) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.BOOKINGS}?memberId=${encodeURIComponent(memberId)}`),
  create: (bookingData) =>
    apiRequest(API_CONFIG.ENDPOINTS.BOOKINGS, {
      method: "POST",
      body: JSON.stringify(bookingData)
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.BOOKINGS}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Attendance API Endpoints (Upgrade B: Front-Desk Check-In Log) ---
export const AttendanceAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.ATTENDANCE),
  getByMember: (memberId) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.ATTENDANCE}?memberId=${encodeURIComponent(memberId)}`),
  getByDate: (date) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.ATTENDANCE}?date=${encodeURIComponent(date)}`),
  checkIn: (memberId) =>
    apiRequest(API_CONFIG.ENDPOINTS.ATTENDANCE, {
      method: "POST",
      body: JSON.stringify({ memberId })
    })
};

// --- Trainers API Endpoints (Upgrade C: Coaches Directory & Management) ---
export const TrainersAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.TRAINERS),
  create: (trainerData) =>
    apiRequest(API_CONFIG.ENDPOINTS.TRAINERS, {
      method: "POST",
      body: JSON.stringify(trainerData)
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.TRAINERS}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Authentication API Endpoints (Partner 1: Session & Role-Based Auth) ---
export const AuthAPI = {
  me: () => apiRequest(API_CONFIG.ENDPOINTS.AUTH),
  login: (credentials) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.AUTH}?action=login`, {
      method: "POST",
      body: JSON.stringify(credentials)
    }),
  register: (payload) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.AUTH}?action=register`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  logout: () =>
    apiRequest(`${API_CONFIG.ENDPOINTS.AUTH}?action=logout`, {
      method: "POST"
    }),
  updatePlan: (plan) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.AUTH}?action=plan`, {
      method: "PUT",
      body: JSON.stringify({ plan })
    })
};

// --- Payments & Billing API Endpoints ---
export const PaymentsAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.PAYMENTS),
  getByMember: (memberId) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.PAYMENTS}?memberId=${encodeURIComponent(memberId)}`),
  record: (paymentData) =>
    apiRequest(API_CONFIG.ENDPOINTS.PAYMENTS, {
      method: "POST",
      body: JSON.stringify(paymentData)
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.PAYMENTS}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Equipment & Maintenance API Endpoints ---
export const EquipmentAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.EQUIPMENT),
  create: (itemData) =>
    apiRequest(API_CONFIG.ENDPOINTS.EQUIPMENT, {
      method: "POST",
      body: JSON.stringify(itemData)
    }),
  update: (id, payload) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.EQUIPMENT}?id=${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.EQUIPMENT}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Personal Workout & PR Logs API Endpoints ---
export const WorkoutsAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.WORKOUTS),
  create: (workoutData) =>
    apiRequest(API_CONFIG.ENDPOINTS.WORKOUTS, {
      method: "POST",
      body: JSON.stringify(workoutData)
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.WORKOUTS}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Gym Announcements API Endpoints ---
export const AnnouncementsAPI = {
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.ANNOUNCEMENTS),
  create: (announcementData) =>
    apiRequest(API_CONFIG.ENDPOINTS.ANNOUNCEMENTS, {
      method: "POST",
      body: JSON.stringify(announcementData)
    }),
  remove: (id) =>
    apiRequest(`${API_CONFIG.ENDPOINTS.ANNOUNCEMENTS}?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

// --- Public External Fitness API (Wger REST API) ---
export const ExerciseLibraryAPI = {
  async fetchExercises() {
    const response = await fetch(API_CONFIG.EXTERNAL.WGER_EXERCISES, {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) {
      throw new Error(`Wger Exercise API error (${response.status})`);
    }
    const data = await response.json();
    const results = Array.isArray(data.results) ? data.results : [];

    return results
      .map((item) => {
        const translation =
          (item.translations || []).find((t) => t.language === 2) ||
          (item.translations || [])[0] ||
          {};
        const rawDesc = String(translation.description || "").replace(/<[^>]+>/g, "").trim();
        return {
          id: item.id,
          name: translation.name || "Gym Exercise",
          category: item.category?.name || "General",
          muscles: (item.muscles || []).map((m) => m.name_en || m.name).filter(Boolean),
          equipment: (item.equipment || []).map((e) => e.name).filter(Boolean),
          description: rawDesc || "Standard gym movement from the Wger Exercise Encyclopedia."
        };
      })
      .filter((ex) => ex.name && ex.name !== "Gym Exercise");
  }
};