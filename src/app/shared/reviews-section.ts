import { ChangeDetectionStrategy, Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { I18n } from '../core/i18n/i18n.service';
import { Api, ReviewList } from '../core/api.service';
import type { Dict } from '../core/i18n/fr';
import { GOVERNORATES } from '../core/governorates';
import { Icon } from './icon';
import { Stars } from './stars';

/**
 * Customer reviews approved by Mongi Bey (home page). Loaded in the browser, so a new review shows
 * without rebuilding the site; nothing at all is shown while there is no approved review.
 */
@Component({
  selector: 'app-reviews-section',
  imports: [Icon, Stars],
  template: `
    @if (data(); as d) {
      @if (d.count > 0) {
        <section class="section reviews" id="avis" aria-labelledby="reviews-title">
          <div class="container">
            <div class="head">
              <div>
                <p class="eyebrow">{{ t().reviews.eyebrow }}</p>
                <h2 class="h2" id="reviews-title">{{ t().reviews.title }}</h2>
                <p class="lead">{{ t().reviews.lead }}</p>
              </div>
              <div class="score card">
                <strong class="ltr avg">{{ fmt(d.average ?? 0) }}</strong>
                <div>
                  <app-stars [value]="d.average ?? 0" [label]="t().reviews.stars.replace('{n}', fmt(d.average ?? 0))" style="--star-size: 22px" />
                  <span class="muted">{{ d.count === 1 ? t().reviews.countOne : t().reviews.count.replace('{n}', '' + d.count) }}</span>
                </div>
              </div>
            </div>

            <ul class="grid" role="list">
              @for (r of shown(); track r.id) {
                <li class="card rv">
                  <div class="top">
                    <app-stars [value]="r.rating" [label]="t().reviews.stars.replace('{n}', '' + r.rating)" />
                    <app-icon name="quote" class="q" />
                  </div>
                  @if (r.comment) { <p class="comment" [attr.dir]="dirOf(r.comment)">{{ r.comment }}</p> }
                  <div class="who">
                    <span class="avatar" aria-hidden="true">{{ initial(r.name) }}</span>
                    <span>
                      <strong [attr.dir]="dirOf(r.name)">{{ r.name }}</strong>
                      <small class="muted">{{ meta(r.city, r.machineCategory, r.createdAt) }}</small>
                    </span>
                  </div>
                  <span class="verified"><app-icon name="circle-check" />{{ t().reviews.verified }}</span>
                </li>
              }
            </ul>
            @if (d.items.length > shown().length) {
              <div class="more"><button type="button" class="btn" (click)="all.set(true)">{{ t().reviews.more }}</button></div>
            }
          </div>
        </section>
      }
    }
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; flex-wrap: wrap; margin-bottom: 32px; }
    .head .lead { max-width: 560px; }
    .score { display: flex; align-items: center; gap: 16px; padding: 16px 22px; }
    .score > div { display: grid; gap: 4px; }
    .avg { font-family: var(--font-display); font-size: 2.6rem; line-height: 1; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
    .rv { display: grid; grid-template-rows: auto 1fr auto auto; gap: 14px; padding: 22px; }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .q { color: var(--accent); opacity: .45; --icon-size: 26px; }
    :host-context([dir='rtl']) .q { transform: scaleX(-1); }
    .comment { margin: 0; color: var(--text-2); line-height: 1.65; white-space: pre-line; overflow-wrap: anywhere;
      display: -webkit-box; -webkit-line-clamp: 7; -webkit-box-orient: vertical; overflow: hidden; }
    .who { display: flex; align-items: center; gap: 12px; }
    .who > span:last-child { display: grid; min-width: 0; }
    .who strong { overflow-wrap: anywhere; }
    .avatar { display: grid; place-items: center; width: 40px; height: 40px; flex: none; border-radius: 50%;
      background: var(--accent-soft); color: var(--accent); font-weight: 800; font-family: var(--font-display); }
    .verified { display: inline-flex; align-items: center; gap: 6px; color: var(--success); font-size: .8rem; font-weight: 650; --icon-size: 15px; }
    .more { display: flex; justify-content: center; margin-top: 24px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsSection {
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  private readonly api = inject(Api);

  protected readonly data = signal<ReviewList | null>(null);
  protected readonly all = signal(false);
  protected readonly shown = computed(() => (this.all() ? this.data()?.items : this.data()?.items.slice(0, 6)) ?? []);

  constructor() {
    // Browser only: never baked into the pre-rendered page. No review or no server: the section stays hidden.
    afterNextRender(() => this.api.reviews().subscribe({ next: (d) => this.data.set(d), error: () => undefined }));
  }

  protected fmt(n: number): string {
    return n.toLocaleString(this.i18n.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  protected initial(name: string): string {
    return (name.trim()[0] ?? '?').toUpperCase();
  }

  /** Arabic text right-to-left, other text left-to-right, whatever the page language */
  protected dirOf(text: string): 'rtl' | 'ltr' {
    return /[؀-ۿ]/.test(text) ? 'rtl' : 'ltr';
  }

  protected meta(city: string, machine: string, at: string): string {
    const m = this.t().machines[machine as keyof Dict['machines']]?.name;
    const date = new Date(at).toLocaleDateString(this.i18n.locale(), { month: 'long', year: 'numeric', timeZone: 'Africa/Tunis' });
    const place = GOVERNORATES.find((g) => g.fr === city)?.[this.i18n.lang()] ?? city;
    return [place, m, date].filter(Boolean).join(' · ');
  }
}
