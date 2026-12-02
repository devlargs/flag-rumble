import { messages } from '@flag-rumble/kid-copy';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Component, type ReactNode } from 'react';
import { Text } from 'react-native';
import { ErrorBoundary } from '../../../app/_layout';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  Stack: () => null,
}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
// The layout's deep-link recovery pulls in the Supabase client; not needed to test the boundary.
jest.mock('../../features/account/recovery', () => ({ recoverFromLink: jest.fn() }));

/** Stand-in for Expo Router's `Try`, which renders a route's `ErrorBoundary` export. */
class Try extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override render() {
    if (this.state.error) {
      return (
        <ErrorBoundary
          error={this.state.error}
          retry={async () => this.setState({ error: undefined })}
        />
      );
    }
    return this.props.children;
  }
}

let shouldThrow = true;
function BrokenScreen() {
  if (shouldThrow) throw new Error('bad profile');
  return <Text>Screen is back</Text>;
}

describe('mobile ErrorBoundary (issue #6)', () => {
  beforeEach(() => {
    shouldThrow = true;
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('shows the friendly fallback when a screen throws, and "Try again" recovers', async () => {
    render(
      <Try>
        <BrokenScreen />
      </Try>,
    );
    expect(screen.getByText(messages.error.title)).toBeTruthy();
    expect(screen.getByRole('button', { name: messages.error.home })).toBeTruthy();
    expect(console.error).toHaveBeenCalledWith(expect.objectContaining({ message: 'bad profile' }));

    shouldThrow = false;
    fireEvent.press(screen.getByRole('button', { name: messages.error.retry }));
    expect(await screen.findByText('Screen is back')).toBeTruthy();
    expect(screen.queryByTestId('error-fallback')).toBeNull();
  });

  it('"Go home" navigates to the start screen', async () => {
    const { router } = jest.requireMock('expo-router') as { router: { replace: jest.Mock } };
    render(
      <Try>
        <BrokenScreen />
      </Try>,
    );
    shouldThrow = false;
    fireEvent.press(screen.getByRole('button', { name: messages.error.home }));
    expect(router.replace).toHaveBeenCalledWith('/');
    expect(await screen.findByText('Screen is back')).toBeTruthy();
  });
});
