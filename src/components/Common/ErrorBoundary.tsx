import React from "react";
import { Button, Card, Container } from "react-bootstrap";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Erro inesperado na interface.",
    };
  }

  override componentDidCatch(error: Error): void {
    console.error("Erro capturado pelo ErrorBoundary:", error);
  }

  handleReload = (): void => {
    window.location.assign("/dashboard");
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <Container className="py-5">
          <Card
            className="mx-auto text-center p-4"
            style={{ maxWidth: "520px" }}
          >
            <Card.Body>
              <div className="fs-1 mb-3">⚠️</div>
              <h3 className="mb-2">Algo deu errado</h3>
              <p className="text-muted mb-4">{this.state.errorMessage}</p>
              <Button variant="primary" onClick={this.handleReload}>
                Voltar para o início
              </Button>
            </Card.Body>
          </Card>
        </Container>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
