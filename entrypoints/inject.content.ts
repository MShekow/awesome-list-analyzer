import { runOnPage } from '../lib/page';

export default defineContentScript({
  matches: [],
  registration: 'runtime',
  main() {
    runOnPage();
  },
});
