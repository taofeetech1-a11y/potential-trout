import { expect, test } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

test('shows onboarding when no habits have been saved', async () => {
  localStorage.clear();
  render(<App />);

  await waitFor(() => {
    expect(screen.getByText(/what do you want/i)).toBeDefined();
  });
});

test('opens the dashboard when saved habits exist', async () => {
  localStorage.setItem('habits', JSON.stringify([{ id: 'water', name: 'Drink water' }]));
  localStorage.setItem('records', JSON.stringify({}));

  render(<App />);

  await waitFor(() => {
    expect(screen.getByText('Drink water')).toBeDefined();
    expect(screen.getByText(/done today/i)).toBeDefined();
  });
});
