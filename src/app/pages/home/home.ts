import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';
import { SITE } from '../../core/site';
import { MACHINES, SERVICES, WORK_PHOTOS, photo, src, srcset } from '../../core/content';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { Spotlight } from '../../shared/spotlight';
import { Counter } from '../../shared/counter';
import { WorkCarousel } from '../../shared/work-carousel';
import { CtaBanner } from '../../shared/cta-banner';
import { ContactSection } from '../../shared/contact-section';
import { MachineViewer } from './machine-viewer';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, Reveal, Spotlight, Counter, WorkCarousel, CtaBanner, ContactSection, MachineViewer],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly services = SERVICES;
  protected readonly machines = MACHINES;
  protected readonly photos = WORK_PHOTOS;
  protected readonly workshop = photo('workshop-mongi-bey');
  protected readonly photo = photo;
  protected readonly src = src;
  protected readonly srcset = srcset;
  protected readonly badgeIcons = ['clock', 'zap', 'map-pin'] as const;
  protected readonly stepIcons = ['clipboard', 'stethoscope', 'wrench', 'circle-check'] as const;
  protected readonly valueIcons = ['scan', 'user', 'shield', 'graduation'] as const;
}
