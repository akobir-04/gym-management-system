// Centralized Asynchronous API Service (Owned by Student 1)
// Handles GET (list & details), POST, PUT, DELETE using async/await and fetch()

import { API_CONFIG } from "../config/config.js";

/**
 * Generic helper function for sending HTTP requests to our REST API.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  const config = {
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
  getAll: () => apiRequest(API_CONFIG.ENDPOINTS.MEMBERS),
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
  }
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