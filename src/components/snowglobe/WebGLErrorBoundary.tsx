import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackText?: string;
}

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[360px] flex-col items-center justify-center p-6 text-center text-sm text-festive-cream/75">
          <p className="font-festive text-xl text-festive-gold">Merry Globe 3D</p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed">
            {this.props.fallbackText ??
              'Tu navegador no pudo iniciar el visor 3D (WebGL). Prueba actualizar tu navegador o habilitar aceleración por hardware.'}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
