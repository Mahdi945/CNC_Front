import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { GalleryCategory, MACHINE_PHOTOS, Photo, WORK_PHOTOS, src, srcset } from '../../core/content';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { Lightbox } from '../../shared/lightbox';
import { CtaBanner } from '../../shared/cta-banner';

type Filter = 'all' | GalleryCategory;

@Component({
  selector: 'app-gallery-page',
  imports: [Icon, Reveal, Lightbox, CtaBanner],
  template: `
    <header class="page-hero bg-grid">
      <div class="container">
        <p class="eyebrow">{{ t().workSection.eyebrow }}</p>
        <h1 class="h1">{{ t().gallery.title }}</h1>
        <p class="lead intro">{{ t().gallery.lead }}</p>
      </div>
    </header>

    <section class="section">
      <div class="container">
        <div class="filters" role="tablist">
          @for (f of filters; track f) {
            <button type="button" role="tab" class="chip" [class.on]="filter() === f" [attr.aria-selected]="filter() === f" (click)="filter.set(f)">
              {{ t().gallery.filters[f] }}
              <span class="count">{{ count(f) }}</span>
            </button>
          }
        </div>

        <div class="masonry">
          @for (p of visible(); track p.name; let i = $index) {
            <button type="button" class="tile" [appReveal]="i % 3" revealFrom="zoom" (click)="openIn(visible(), i)" [attr.aria-label]="t().gallery.open + ' : ' + t().gallery.captions[p.name]">
              <img [src]="src(p, 960)" [srcset]="srcset(p)" sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 400px"
                [alt]="t().gallery.captions[p.name]" [style.aspect-ratio]="p.ratio" loading="lazy" decoding="async" />
              <span class="overlay">
                <span class="tag">{{ t().gallery.filters[p.category] }}</span>
                <span class="cap">{{ t().gallery.captions[p.name] }}</span>
              </span>
              <span class="zoom"><app-icon name="search" /></span>
            </button>
          }
        </div>
      </div>
    </section>

    <!-- Illustration photos (not our interventions), always credited -->
    <section class="section section--alt">
      <div class="container">
        <div class="section-head" appReveal revealFrom="start">
          <p class="eyebrow">{{ t().gallery.catalogEyebrow }}</p>
          <h2 class="h2">{{ t().gallery.catalogTitle }}</h2>
          <p class="lead">{{ t().gallery.catalogLead }}</p>
        </div>
        <div class="catalog">
          @for (p of catalog; track p.name; let i = $index) {
            <figure class="cat" [appReveal]="i % 4" revealFrom="up">
              <button type="button" class="cat-img" (click)="openIn(catalog, i)" [attr.aria-label]="t().gallery.open + ' : ' + t().gallery.captions[p.name]">
                <img [src]="src(p, 480)" [srcset]="srcset(p)" sizes="(max-width: 640px) 100vw, 320px" [alt]="t().gallery.captions[p.name]" loading="lazy" decoding="async" />
              </button>
              <figcaption>
                <strong>{{ t().gallery.captions[p.name] }}</strong>
                <a [href]="p.credit!.url" target="_blank" rel="noopener">{{ t().gallery.credit }} : {{ p.credit!.author }} · {{ p.credit!.license }}</a>
              </figcaption>
            </figure>
          }
        </div>
      </div>
    </section>

    @if (open() !== null) {
      <app-lightbox [photos]="lightboxPhotos()" [(index)]="open" />
    }
    <app-cta-banner />
  `,
  styles: `
    .intro { max-width: 680px; }
    .filters { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 32px; }
    .chip { cursor: pointer; transition: all .2s; }
    .chip:hover { border-color: var(--accent); }
    .chip.on { background: var(--accent); color: var(--on-accent); border-color: transparent; }
    .count { padding: 0 7px; border-radius: 99px; background: var(--surface-3); font-size: .75rem; color: var(--text-2); }
    .chip.on .count { background: rgb(0 0 0 / .15); color: inherit; }
    .masonry { columns: 3 320px; column-gap: 18px; }
    .tile { position: relative; display: block; width: 100%; margin: 0 0 18px; padding: 0; border: 1px solid var(--border); border-radius: 20px;
      overflow: hidden; background: var(--surface-2); break-inside: avoid; }
    .tile img { width: 100%; object-fit: cover; transition: transform .8s var(--ease); }
    .tile:hover img { transform: scale(1.05); }
    .overlay { position: absolute; inset: auto 0 0; display: grid; gap: 6px; justify-items: start; padding: 48px 18px 16px; text-align: start;
      color: #fff; background: linear-gradient(transparent, rgb(3 7 14 / .88)); }
    .tag { padding: 3px 10px; border-radius: 99px; background: var(--accent); color: var(--on-accent); font-size: .75rem; font-weight: 700; }
    .cap { font-weight: 600; }
    .zoom { position: absolute; top: 12px; inset-inline-end: 12px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%;
      background: rgb(3 7 14 / .5); color: #fff; opacity: 0; transition: .3s; --icon-size: 18px; }
    .tile:hover .zoom { opacity: 1; }
    .catalog { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 18px; }
    .cat { margin: 0; display: grid; gap: 10px; }
    .cat-img { padding: 0; border: 1px solid var(--border); border-radius: 18px; overflow: hidden; background: var(--surface-2); }
    .cat-img img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; transition: transform .8s var(--ease); }
    .cat-img:hover img { transform: scale(1.05); }
    .cat figcaption { display: grid; gap: 2px; padding-inline: 4px; }
    .cat figcaption strong { font-size: .95rem; }
    .cat figcaption a { justify-self: start; padding-block: 4px; color: var(--muted); font-size: .8rem; }
    .cat figcaption a:hover { color: var(--accent); text-decoration: underline; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalleryPage {
  protected readonly t = inject(I18n).t;
  protected readonly filters: Filter[] = ['all', 'electrical', 'controls', 'machines', 'workshop'];
  protected readonly filter = signal<Filter>('all');
  protected readonly open = signal<number | null>(null);
  protected readonly catalog = MACHINE_PHOTOS;
  protected readonly lightboxPhotos = signal<Photo[]>([]);
  protected openIn(list: Photo[], i: number): void {
    this.lightboxPhotos.set(list);
    this.open.set(i);
  }
  protected readonly visible = computed(() =>
    this.filter() === 'all' ? WORK_PHOTOS : WORK_PHOTOS.filter((p) => p.category === this.filter()),
  );
  protected readonly src = src;
  protected readonly srcset = srcset;
  protected count(f: Filter): number {
    return f === 'all' ? WORK_PHOTOS.length : WORK_PHOTOS.filter((p) => p.category === f).length;
  }
}
