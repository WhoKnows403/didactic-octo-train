import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './app/App';

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) {
    return;
  }

  const app = new App(root);
  void app.init();
}

bootstrap();
