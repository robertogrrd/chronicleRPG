import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';

// Create auth context
const AuthContext = createContext();

// Initial state
const initialState = {
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  user: null,
  loading: true,
  error: null
};

// Debug initial state
console.log('AuthContext initial state:', {
  token: localStorage.getItem('token'),
  tokenExists: !!localStorage.getItem('token'),
  initialState
});

// Auth reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case 'USER_LOADED':
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload,
        loading: false,
        error: null
      };
    case 'LOGIN_SUCCESS':
      localStorage.setItem('token', action.payload.token);
      return {
        ...state,
        token: action.payload.token,
        isAuthenticated: true,
        user: action.payload.user,
        loading: false,
        error: null
      };
    case 'REGISTER_SUCCESS':
      localStorage.setItem('token', action.payload.token);
      return {
        ...state,
        token: action.payload.token,
        isAuthenticated: true,
        user: action.payload.user,
        loading: false,
        error: null
      };
    case 'AUTH_ERROR':
    case 'LOGIN_FAIL':
    case 'REGISTER_FAIL':
    case 'LOGOUT':
      localStorage.removeItem('token');
      return {
        ...state,
        token: null,
        isAuthenticated: false,
        user: null,
        loading: false,
        error: action.payload
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      };
    default:
      return state;
  }
};

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Set auth token header
  if (state.token) {
    axios.defaults.headers.common['x-auth-token'] = state.token;
  } else {
    delete axios.defaults.headers.common['x-auth-token'];
  }

  // Load user on mount
  useEffect(() => {
    const loadUser = async () => {
      console.log('loadUser called, token exists:', !!state.token);
      
      if (state.token) {
        try {
          const res = await axios.get('/api/auth/user');
          console.log('User loaded successfully:', res.data);
          dispatch({ type: 'USER_LOADED', payload: res.data });
        } catch (err) {
          console.log('Failed to load user:', err.message);
          dispatch({ type: 'AUTH_ERROR', payload: 'Token invalid' });
        }
      } else {
        // No token, set loading to false and mark as not authenticated
        console.log('No token found, setting loading to false');
        dispatch({ type: 'AUTH_ERROR', payload: null });
      }
    };

    loadUser();
  }, [state.token]);

  // Register user
  const register = async (formData) => {
    try {
      const res = await axios.post('/api/auth/register', formData);
      dispatch({ type: 'REGISTER_SUCCESS', payload: res.data });
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'Registration failed';
      dispatch({ type: 'REGISTER_FAIL', payload: error });
      return { success: false, error };
    }
  };

  // Login user
  const login = async (formData) => {
    try {
      const res = await axios.post('/api/auth/login', formData);
      dispatch({ type: 'LOGIN_SUCCESS', payload: res.data });
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.error || 'Login failed';
      dispatch({ type: 'LOGIN_FAIL', payload: error });
      return { success: false, error };
    }
  };

  // Logout user
  const logout = () => {
    dispatch({ type: 'LOGOUT' });
  };

  // Clear errors
  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  // Update user profile
  const updateUser = (userData) => {
    dispatch({ type: 'UPDATE_USER', payload: userData });
  };

  // Check if user is authenticated
  const isAuthenticated = () => {
    return state.isAuthenticated && !!state.token;
  };

  // Get current user
  const getCurrentUser = () => {
    return state.user;
  };

  // Get auth token
  const getToken = () => {
    return state.token;
  };

  // Debug logging
  console.log('AuthContext state:', {
    token: state.token,
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    loading: state.loading,
    error: state.error
  });

  const value = {
    token: state.token,
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    loading: state.loading,
    error: state.error,
    register,
    login,
    logout,
    clearError,
    updateUser,
    isAuthenticatedFn: isAuthenticated,
    getCurrentUser,
    getToken
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
