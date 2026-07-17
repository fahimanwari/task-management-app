// Centralized authentication utilities
import { useNavigate } from 'react-router-dom';

// Centralized logout function
export const logout = async (navigate) => {
  try {
    // Call backend logout endpoint (cookie-based)
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    // Clear all local storage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    // Multi-tab logout sync
    localStorage.setItem('logout', Date.now());
    // Dispatch logout event for Socket.IO disconnection
    window.dispatchEvent(new Event('userLogout'));
    // Navigate to home page
    if (navigate) {
      navigate('/');
    } else {
      window.location.href = '/';
    }
  }
};

// Multi-tab logout sync
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'logout') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('userLogout'));
      window.location.href = '/';
    }
  });
}

// Fetch wrapper with automatic token refresh.
// Handles both 401 (expired) and 403 (invalid signature) by attempting
// a refresh-token round-trip before giving up and logging the user out.
export async function fetchWithAuth(url, options = {}) {
  let token = localStorage.getItem('token');

  const buildHeaders = (t) => ({
    ...(options.headers || {}),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  });

  let res = await fetch(url, {
    ...options,
    headers: buildHeaders(token),
    credentials: 'include',
  });

  // On 401 or 403, attempt silent token refresh then retry once
  if (res.status === 401 || res.status === 403) {
    try {
      const refreshRes = await fetch('/api/auth/refresh-token', {
        method: 'POST',
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const { token: newToken } = await refreshRes.json();
        localStorage.setItem('token', newToken);
        // Retry the original request with the new token
        res = await fetch(url, {
          ...options,
          headers: buildHeaders(newToken),
          credentials: 'include',
        });
      } else {
        // Refresh failed — session is truly expired, log out
        await logout();
        throw new Error('Session expired');
      }
    } catch (err) {
      if (err.message === 'Session expired') throw err;
      // Network error during refresh — log out
      await logout();
      throw new Error('Session expired');
    }
  }

  return res;
}

// Check if user is authenticated
export const isAuthenticated = () => {
  const token = localStorage.getItem('token');
  return !!token;
};

// Get current user
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  }
  return null;
};

// Check if user is super admin
export const isSuperAdmin = () => {
  const user = getCurrentUser();
  return user && (user.role === 'super_admin' || user.username === 'su-admin');
}; 