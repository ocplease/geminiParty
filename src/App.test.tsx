// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('GeminiParty app shell', () => {
  it('starts on the registration screen with Cloud Run/Gemini controls visible', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'GeminiParty' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start camera' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generate Gemini questions' })).toBeInTheDocument();
  });
});
