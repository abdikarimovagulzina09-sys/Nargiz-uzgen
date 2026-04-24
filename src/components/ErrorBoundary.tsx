import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    const { hasError, error } = this.state;
    const { children } = this.props;

    if (hasError) {
      let displayMessage = "Что-то пошло не так. Пожалуйста, обновите страницу.";
      
      try {
        // Check if it's our JSON firestore error
        const parsed = JSON.parse(error?.message || "");
        if (parsed.error) {
          if (parsed.error.includes("timeout") || parsed.error.includes("время ожидания")) {
            displayMessage = "Сервер долго не отвечает. Пожалуйста, проверьте интернет и обновите страницу.";
          } else if (parsed.error.includes("permission")) {
            displayMessage = "Ошибка доступа. Попробуйте войти через Google в админ-панели или обратитесь к администратору.";
          } else {
            displayMessage = `Произошла ошибка: ${parsed.error}`;
          }
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen bg-dark flex items-center justify-center p-6 text-center">
          <div className="glass-card p-8 rounded-3xl border border-red-500/30 max-w-md">
            <h2 className="text-2xl font-bold text-white mb-4">Упс! Ошибка</h2>
            <p className="text-gray-400 mb-6">
              {displayMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-gold text-dark font-bold py-3 px-8 rounded-xl hover:bg-gold-light transition-all"
            >
              Обновить страницу
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

export default ErrorBoundary;
