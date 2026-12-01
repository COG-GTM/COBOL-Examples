import { Routes } from '@angular/router';
import { EXAMPLES } from './examples.registry';
import { Home } from './home/home';

export const routes: Routes = [
  { path: '', component: Home, title: 'COBOL Examples' },
  ...EXAMPLES.map((example) => ({
    path: example.path,
    title: `${example.title} | COBOL Examples`,
    loadComponent: example.load,
  })),
  { path: '**', redirectTo: '' },
];
