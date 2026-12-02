import { fireEvent, render, screen } from '@testing-library/react-native';
import { Flag } from '../../../components/Flag';
import { DifficultyToggle, RegionPicker, RelaxedSwitch, SoundSwitch } from '../components/SettingsPickers';
import { PrimaryButton } from '../ui';

describe('mobile accessibility (FR-027, constitution VI)', () => {
  it('quiz flags are images with a label that does not reveal the answer', () => {
    render(<Flag code="PE" label="Flag, question 3 of 10" />);
    const flag = screen.getByRole('image', { name: 'Flag, question 3 of 10' });
    expect(flag).toBeTruthy();
    expect(flag.props.accessibilityLabel).not.toMatch(/Peru/);
  });

  it('region choices are radio buttons with selected state', () => {
    const onChange = jest.fn();
    render(<RegionPicker value="World" onChange={onChange} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(6);
    expect(screen.getByRole('radio', { name: /World/ }).props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(screen.getByRole('radio', { name: /Europe/ }));
    expect(onChange).toHaveBeenCalledWith('Europe');
  });

  it('difficulty choices describe what they mean', () => {
    render(<DifficultyToggle value="easy" onChange={jest.fn()} />);
    expect(screen.getByRole('radio', { name: /Easy, Famous flags/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /Hard, All flags/ })).toBeTruthy();
  });

  it('switches have spoken labels', () => {
    render(
      <>
        <RelaxedSwitch value={false} onChange={jest.fn()} />
        <SoundSwitch muted={false} onChange={jest.fn()} />
      </>,
    );
    expect(screen.getByLabelText(/No timer, Take your time/)).toBeTruthy();
    expect(screen.getByLabelText('Sound')).toBeTruthy();
  });

  it('Play reports its disabled state to screen readers', () => {
    render(<PrimaryButton label="Play!" onPress={jest.fn()} disabled />);
    expect(screen.getByRole('button', { name: 'Play!' }).props.accessibilityState).toMatchObject({ disabled: true });
  });
});
