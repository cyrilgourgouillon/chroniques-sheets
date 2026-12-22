import { Component, type ErrorInfo, type ReactNode } from 'react';
import ErrorScreen from './ErrorScreen';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: unknown;
  failed: boolean;
  componentStack: string | null;
}

/** Last line of defence: a rendering error shows a way out instead of a blank page. */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: null, failed: false, componentStack: null };
  }

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> {
    return { error, failed: true };
  }

  componentDidCatch(error: unknown, { componentStack }: ErrorInfo) {
    console.error('[fiche] erreur d’affichage', error, componentStack);
    this.setState({ componentStack: componentStack ?? null });
  }

  render() {
    const { error, failed, componentStack } = this.state;
    const { children } = this.props;
    return failed ? <ErrorScreen error={error} componentStack={componentStack} /> : children;
  }
}
