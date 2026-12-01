import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';
import { EXAMPLES } from '../examples.registry';

describe('Home', () => {
  it('links to every example', async () => {
    const fixture = TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).createComponent(Home);
    await fixture.whenStable();
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a.example-link'),
    ).map((a) => a.getAttribute('href'));
    expect(links.sort()).toEqual(EXAMPLES.map((e) => `/${e.path}`).sort());
  });
});
