import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';

function renderApp() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  );
}

describe('Wuala 2008 App', () => {
  it('renders chrome and opens new folder dialog', async () => {
    renderApp();

    expect(screen.getByText(/Wuala 2008/i)).toBeInTheDocument();
    expect(screen.getByText('Roadmap Q4.pdf')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByText('Neuer Ordner'));

    expect(screen.getByText('Neuer Wuala Ordner')).toBeInTheDocument();
  });
});
