import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SAVE_KEY } from '../game/state';

interface Props {
  children: ReactNode;
  /** Компактний варіант для окліка помилкової підсцени (наприклад, завдання) */
  compact?: boolean;
  onReset?: () => void;
}

export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Експедиція 2027]', error, info.componentStack);
  }

  private retry = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  private hardReset = () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    if (this.props.compact) {
      return (
        <div className="panel mx-auto my-6 max-w-md p-6 text-center">
          <h3 className="font-display text-2xl text-ember-200">Ця частина локації не відкрилась</h3>
          <p className="mt-2 text-sm text-parchment-dim">
            Щось пішло не так із завданням. Прогрес збережено — спробуй ще раз.
          </p>
          <button type="button" className="btn btn-primary mt-4 px-5 py-2.5" onClick={this.retry}>
            Повернутися до локації
          </button>
        </div>
      );
    }

    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-night-950 p-6 text-center">
        <h1 className="font-display text-4xl text-ember-200">Вогонь на мить змерк</h1>
        <p className="max-w-md text-parchment-dim">
          Сталася неочікувана помилка. Твій прогрес збережено — онови сторінку, щоб продовжити
          експедицію.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary px-6 py-2.5" onClick={() => window.location.reload()}>
            Оновити сторінку
          </button>
          <button type="button" className="btn btn-danger px-6 py-2.5" onClick={this.hardReset}>
            Почати заново
          </button>
        </div>
      </div>
    );
  }
}
