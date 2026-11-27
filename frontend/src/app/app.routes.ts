import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'My To-Do',
    loadComponent: () =>
      import('./features/todos/home-page/home-page.component').then((m) => m.HomePageComponent),
  },
  {
    path: 'lists',
    title: 'All lists · My To-Do',
    loadComponent: () =>
      import('./features/lists/lists-page/lists-page.component').then((m) => m.ListsPageComponent),
  },
  {
    path: 'lists/:id',
    title: 'List · My To-Do',
    loadComponent: () =>
      import('./features/lists/list-detail-page/list-detail-page.component').then(
        (m) => m.ListDetailPageComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
