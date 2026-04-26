import React from 'react';
import { WifiOff, RefreshCw, Server, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface ConnectionStatusProps {
  isConnected: boolean | null;
  checking: boolean;
  onRetry: () => void;
  className?: string;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  isConnected,
  checking,
  onRetry,
  className = '',
}) => {
  if (checking) {
    return (
      <Alert className={`border-muted ${className}`}>
        <RefreshCw className="h-4 w-4 animate-spin" />
        <AlertTitle>Connecting...</AlertTitle>
        <AlertDescription>Checking backend connection</AlertDescription>
      </Alert>
    );
  }

  if (isConnected === false) {
    return (
      <Alert variant="destructive" className={className}>
        <WifiOff className="h-4 w-4" />
        <AlertTitle>Backend Offline</AlertTitle>
        <AlertDescription className="flex flex-col gap-2">
          <span>Cannot connect to the server at localhost:5000</span>
          <div className="flex gap-2 mt-2">
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="h-3 w-3 mr-1" />
              Retry
            </Button>
          </div>
          <span className="text-xs mt-2 opacity-80">
            Make sure to run: <code className="bg-background/20 px-1 rounded">cd backend-code && npm start</code>
          </span>
        </AlertDescription>
      </Alert>
    );
  }

  if (isConnected === true) {
    return (
      <Alert className={`border-green-500/50 bg-green-500/10 ${className}`}>
        <CheckCircle2 className="h-4 w-4 text-green-500" />
        <AlertTitle className="text-green-700 dark:text-green-400">Connected</AlertTitle>
        <AlertDescription className="text-green-600 dark:text-green-300">
          Backend server is running
        </AlertDescription>
      </Alert>
    );
  }

  return null;
};

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}>
      {icon && <div className="text-muted-foreground mb-4">{icon}</div>}
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      {description && (
        <p className="text-muted-foreground text-sm max-w-sm mb-4">{description}</p>
      )}
      {action}
    </div>
  );
};

interface LoadingStateProps {
  message?: string;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading...',
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      <RefreshCw className="h-8 w-8 animate-spin text-primary mb-4" />
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
};

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Error',
  message,
  onRetry,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 ${className}`}>
      <Server className="h-12 w-12 text-destructive mb-4" />
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm text-center max-w-sm mb-4">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Try Again
        </Button>
      )}
    </div>
  );
};
