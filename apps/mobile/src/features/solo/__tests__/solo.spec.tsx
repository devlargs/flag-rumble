import { fireEvent, render, screen } from '@testing-library/react-native';
import { AnswerButton } from '../components/AnswerButton';
import { FeedbackPanel } from '../components/FeedbackPanel';
import { TimerRing } from '../components/TimerRing';

describe('AnswerButton (mobile)', () => {
  it('calls onPick with its code', () => {
    const onPick = jest.fn();
    render(<AnswerButton code="PE" label="Peru" state="idle" disabled={false} onPick={onPick} />);
    fireEvent.press(screen.getByRole('button', { name: 'Peru' }));
    expect(onPick).toHaveBeenCalledWith('PE');
  });

  it('labels the correct answer with words, not color alone', () => {
    render(<AnswerButton code="PE" label="Peru" state="answer" disabled onPick={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Peru, Answer' })).toBeTruthy();
    expect(screen.getByText('✓ Answer')).toBeTruthy();
  });

  it('does not fire when disabled (first answer only)', () => {
    const onPick = jest.fn();
    render(<AnswerButton code="PE" label="Peru" state="other" disabled onPick={onPick} />);
    fireEvent.press(screen.getByRole('button', { name: 'Peru' }));
    expect(onPick).not.toHaveBeenCalled();
  });
});

describe('FeedbackPanel (mobile)', () => {
  it('shows the gentle line and Next', () => {
    const onNext = jest.fn();
    render(<FeedbackPanel kind="miss" line="Nice try! This is Peru." points={0} onNext={onNext} />);
    expect(screen.getByText(/Nice try! This is Peru\./)).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: /Next/ }));
    expect(onNext).toHaveBeenCalled();
  });
});

describe('TimerRing (mobile)', () => {
  it('has a spoken label and a visible number', () => {
    render(<TimerRing remainingMs={12_300} />);
    expect(screen.getByLabelText('13 seconds left')).toBeTruthy();
    expect(screen.getByText('13')).toBeTruthy();
  });
});
