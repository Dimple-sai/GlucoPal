import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ReadingForm from './ReadingForm';
import { todayString } from '../utils/dates';

const setup = (onSubmit = vi.fn().mockResolvedValue()) => {
  render(<ReadingForm defaultDate={todayString()} onSubmit={onSubmit} />);
  return { onSubmit, user: userEvent.setup() };
};

describe('ReadingForm', () => {
  it('shows an error when the value is empty and does not submit', async () => {
    const { onSubmit, user } = setup();
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows the range error for values outside 40-600', async () => {
    const { onSubmit, user } = setup();
    await user.type(screen.getByLabelText(/glucose value/i), '30');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a future date', async () => {
    const { onSubmit, user } = setup();
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2999-01-01' } });
    await user.type(screen.getByLabelText(/glucose value/i), '110');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid reading as a number', async () => {
    const { onSubmit, user } = setup();
    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '135');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(onSubmit).toHaveBeenCalledWith({ date: todayString(), slot: 'after_lunch', value: 135 });
  });

  it('shows the error returned by the server (e.g. duplicate slot)', async () => {
    const err = Object.assign(new Error('x'), {
      errors: { slot: 'You already have an After lunch reading for this date.' },
    });
    const { user } = setup(vi.fn().mockRejectedValue(err));
    await user.type(screen.getByLabelText(/glucose value/i), '135');
    await user.click(screen.getByRole('button', { name: /add reading/i }));
    expect(
      await screen.findByText('You already have an After lunch reading for this date.')
    ).toBeInTheDocument();
  });
});
