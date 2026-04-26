// Custom hook for API calls with loading and error states
import { useState, useEffect, useCallback } from 'react';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  isOffline: boolean;
}

interface UseApiOptions {
  immediate?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
}

export function useApi<T>(
  apiCall: () => Promise<any>,
  options: UseApiOptions = { immediate: true }
) {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: options.immediate ?? true,
    error: null,
    isOffline: !navigator.onLine,
  });

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const result = await apiCall();
      
      if (result.success || result.data) {
        const data = result.data || result;
        setState({ data, loading: false, error: null, isOffline: false });
        options.onSuccess?.(data);
        return data;
      } else {
        const errorMsg = result.message || result.error || 'Request failed';
        setState(prev => ({ ...prev, loading: false, error: errorMsg, isOffline: false }));
        options.onError?.(errorMsg);
        return null;
      }
    } catch (error) {
      const isNetworkError = error instanceof TypeError && error.message === 'Failed to fetch';
      const errorMsg = isNetworkError 
        ? 'Cannot connect to server. Please check if the backend is running.' 
        : (error instanceof Error ? error.message : 'An error occurred');
      
      setState({ 
        data: null, 
        loading: false, 
        error: errorMsg, 
        isOffline: isNetworkError 
      });
      options.onError?.(errorMsg);
      return null;
    }
  }, [apiCall]);

  useEffect(() => {
    if (options.immediate) {
      execute();
    }
  }, []);

  const refetch = useCallback(() => execute(), [execute]);

  return { ...state, refetch, execute };
}

// Hook for checking backend connection
export function useBackendStatus() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);

  const checkConnection = useCallback(async () => {
    setChecking(true);
    try {
      const response = await fetch('http://localhost:5000/api/health', {
        method: 'GET',
        signal: AbortSignal.timeout(3000),
      });
      setIsConnected(response.ok);
    } catch {
      setIsConnected(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkConnection();
    
    // Check connection every 30 seconds
    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, [checkConnection]);

  return { isConnected, checking, checkConnection };
}
