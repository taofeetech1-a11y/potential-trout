import { beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  window.alert = vi.fn();
  localStorage.clear();
});

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

test('shows onboarding when no habits have been saved', async () => {
  localStorage.clear();
  render(<App />);

  await waitFor(() => {
    expect(screen.getByText(/what do you want/i)).toBeDefined();
  });
});

test('opens the dashboard with a summary and streak when saved habits exist', async () => {
  const today = dateKey(new Date());
  localStorage.setItem('habits', JSON.stringify([
    { id: 'water', name: 'Drink water' },
    { id: 'read', name: 'Read' }
  ]));
  localStorage.setItem('records', JSON.stringify({
    [today]: { water: true, read: false }
  }));

  render(<App />);

  await waitFor(() => {
    expect(screen.getByText(/1 of 2 habits done/i)).toBeDefined();
    expect(screen.getByText(/current streak/i)).toBeDefined();
    expect(screen.getByText('Drink water')).toBeDefined();
  });
});

test('offers a local backup export from the manage screen', async () => {
  localStorage.setItem('habits', JSON.stringify([
    { id: 'water', name: 'Drink water' }
  ]));
  localStorage.setItem('records', JSON.stringify({}));

  const createObjectURL = vi.fn(() => 'blob:mock');
  const revokeObjectURL = vi.fn();
  const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

  Object.defineProperty(URL, 'createObjectURL', { writable: true, value: createObjectURL });
  Object.defineProperty(URL, 'revokeObjectURL', { writable: true, value: revokeObjectURL });

  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: /manage/i }));

  const exportButton = await screen.findByRole('button', { name: /export backup/i });
  fireEvent.click(exportButton);

  expect(createObjectURL).toHaveBeenCalledTimes(1);
  expect(clickSpy).toHaveBeenCalled();

  clickSpy.mockRestore();
});

test('restores data from a previously exported backup file during onboarding', async () => {
  localStorage.clear();
  render(<App />);

  const backup = JSON.stringify({
    habits: [{ id: 'sleep', name: 'Sleep 8 hours' }],
    records: { '2026-08-29': { sleep: true } }
  });

  const file = new File([backup], 'habit-backup.json', { type: 'application/json' });
  const input = await screen.findByLabelText(/restore backup/i);
  fireEvent.change(input, { target: { files: [file] } });

  await waitFor(() => {
    expect(JSON.parse(localStorage.getItem('habits'))).toEqual([
      { id: 'sleep', name: 'Sleep 8 hours' }
    ]);
    expect(JSON.parse(localStorage.getItem('records'))).toEqual({
      '2026-08-29': { sleep: true }
    });
    expect(screen.getByText('Sleep 8 hours')).toBeDefined();
  });
});

test('persists the reminder toggle in local storage', async () => {
  localStorage.setItem('habits', JSON.stringify([
    { id: 'water', name: 'Drink water' }
  ]));
  localStorage.setItem('records', JSON.stringify({}));

  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: /manage/i }));

  const toggle = await screen.findByLabelText(/enable reminder/i);
  fireEvent.click(toggle);

  await waitFor(() => {
    expect(JSON.parse(localStorage.getItem('habit-reminder') || '{}')).toMatchObject({
      enabled: true
    });
  });
});
