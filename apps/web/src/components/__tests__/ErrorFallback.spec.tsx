import { messages } from '@flag-rumble/kid-copy';
import { fireEvent, render, screen } from '@testing-library/react';
import { Component, useState, type ComponentType, type ReactNode } from 'react';
import RouteError from '../../app/error';
import BattleError from '../../app/battle/error';
import GlobalError from '../../app/global-error';

type FallbackProps = { error: unknown; retry: () => void };

/** Stand-in for the boundary Next.js builds from `error.tsx`. */
class Boundary extends Component<
  { fallback: ComponentType<FallbackProps>; children: ReactNode },
  { error: unknown }
> {
  override state: { error: unknown } = { error: null };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  override render() {
    const { fallback: Fallback } = this.props;
    if (this.state.error) return <Fallback error={this.state.error} retry={() => this.setState({ error: null })} />;
    return this.props.children;
  }
}

let shouldThrow = true;
function BrokenPage() {
  if (shouldThrow) throw new Error('bad snapshot shape');
  return <p>Page is back</p>;
}

describe('error boundaries (issue #6)', () => {
  beforeEach(() => {
    shouldThrow = true;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('shows the friendly fallback when a page throws, and "Try again" recovers', () => {
    render(
      <Boundary fallback={RouteError}>
        <BrokenPage />
      </Boundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(messages.error.title);
    expect(screen.getByRole('link', { name: messages.error.home })).toHaveAttribute('href', '/');
    expect(console.error).toHaveBeenCalledWith(expect.objectContaining({ message: 'bad snapshot shape' }));

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: messages.error.retry }));
    expect(screen.getByText('Page is back')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('points a battle crash back to solo play', () => {
    render(
      <Boundary fallback={BattleError}>
        <BrokenPage />
      </Boundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(messages.error.battleBody);
  });

  it('global error calls retry', () => {
    const retry = vi.fn();
    function Harness() {
      const [error] = useState(() => new Error('root layout broke'));
      return <GlobalError error={error} retry={retry} />;
    }
    render(<Harness />, { container: document.documentElement });
    fireEvent.click(screen.getByRole('button', { name: messages.error.retry }));
    expect(retry).toHaveBeenCalled();
  });
});
