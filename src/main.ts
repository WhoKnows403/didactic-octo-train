import './styles/fonts.css';
import { loadRuntimeConfig } from './app/config';

async function bootstrap(): Promise<void> {
  const root = document.getElementById('app');
  if (!root) {
    return;
  }

  const config = await loadRuntimeConfig();
  root.setAttribute('data-api-base', config.apiBaseUrl);
  root.setAttribute('data-bootstrapped', 'true');
  root.textContent = 'Insight v2.0';
}

void bootstrap();
