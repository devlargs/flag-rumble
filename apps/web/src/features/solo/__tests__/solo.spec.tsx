import { fireEvent, render, screen } from '@testing-library/react';
import { AnswerButton } from '../components/AnswerButton';
import { FeedbackPanel } from '../components/FeedbackPanel';
import { TimerRing } from '../components/TimerRing';

describe('AnswerButton', () => {
  it('calls onPick with its country code', () => {
    const onPick = vi.fn();
    render(<AnswerButton code="PE" label="Peru" state="idle" disabled={false} onPick={onPick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Peru' }));
    expect(onPick).toHaveBeenCalledWith('PE');
  });

  it('marks the answer with an icon and words, not color alone (FR-016)', () => {
    render(<AnswerButton code="PE" label="Peru" state="answer" disabled onPick={vi.fn()} />);
    expect(screen.getByRole('button')).toHaveTextContent('✓ Answer');
  });

  it('shows a wrong pick with no badge (no red X, FR-017)', () => {
    render(<AnswerButton code="CL" label="Chile" state="picked" disabled onPick={vi.fn()} />);
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent(/^Chile$/);
    expect(button).toHaveAttribute('data-state', 'picked');
  });
});

describe('FeedbackPanel', () => {
  it('announces the line politely and moves on with Next', () => {
    const onNext = vi.fn();
    render(<FeedbackPanel kind="miss" line="Nice try! This is Peru." points={0} onNext={onNext} />);
    expect(screen.getByRole('status')).toHaveTextContent('Nice try! This is Peru.');
    expect(screen.getByRole('status')).not.toHaveTextContent('+');
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(onNext).toHaveBeenCalled();
  });

  it('shows points for a correct answer', () => {
    render(<FeedbackPanel kind="correct" line="Yes! That's Peru!" points={176} onNext={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('+176');
  });
});

describe('TimerRing', () => {
  it('shows whole seconds as a number and an accessible label', () => {
    render(<TimerRing remainingMs={12_300} />);
    expect(screen.getByRole('timer', { name: '13 seconds left' })).toHaveTextContent('13');
  });
});
