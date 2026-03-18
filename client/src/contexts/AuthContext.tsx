import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { User, AuthState, LoginCredentials, RegisterData } from '@/types/user';
import { authApi } from '@/api';

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthAction =
  | { type: 'LOGIN_START' }
  | { type: 'LOGIN_SUCCESS'; payload: User }
  | { type: 'LOGIN_ERROR' }
  | { type: 'LOGOUT' };

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN_START': return { ...state, isLoading: true };
    case 'LOGIN_SUCCESS': return { user: action.payload, isAuthenticated: true, isLoading: false };
    case 'LOGIN_ERROR': return { user: null, isAuthenticated: false, isLoading: false };
    case 'LOGOUT': return { user: null, isAuthenticated: false, isLoading: false };
    default: return state;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, {
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    const token = localStorage.getItem('finpilot_token');
    if (token) {
      authApi.getMe()
        .then((user: User) => dispatch({ type: 'LOGIN_SUCCESS', payload: user }))
        .catch(() => {
          localStorage.removeItem('finpilot_token');
          dispatch({ type: 'LOGIN_ERROR' });
        });
    } else {
      dispatch({ type: 'LOGIN_ERROR' });
    }
  }, []);

  const login = async (credentials: LoginCredentials) => {
    dispatch({ type: 'LOGIN_START' });
    try {
      const { token, user } = await authApi.login({ email: credentials.email, password: credentials.password });
      if (credentials.rememberMe) {
        localStorage.setItem('finpilot_token', token);
      } else {
        sessionStorage.setItem('finpilot_token', token);
        localStorage.setItem('finpilot_token', token);
      }
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } catch (error) {
      dispatch({ type: 'LOGIN_ERROR' });
      throw error;
    }
  };

  const register = async (data: RegisterData) => {
    dispatch({ type: 'LOGIN_START' });
    try {
      const { token, user } = await authApi.register({
        email: data.email,
        password: data.password,
        name: data.name,
        role: data.role,
      });
      localStorage.setItem('finpilot_token', token);
      dispatch({ type: 'LOGIN_SUCCESS', payload: user });
    } catch (error) {
      dispatch({ type: 'LOGIN_ERROR' });
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('finpilot_token');
    sessionStorage.removeItem('finpilot_token');
    dispatch({ type: 'LOGOUT' });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
