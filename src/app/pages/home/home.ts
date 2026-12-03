import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';
import { SITE } from '../../core/site';
import { MACHINES, MACHINE_PHOTOS, PORTRAIT, SERVICES, WORK_PHOTOS, src, srcset } from '../../core/content';
import { Icon } from '../../shared/icon';
import { Reveal } from '../../shared/reveal';
import { Spotlight } from '../../shared/spotlight';
import { Counter } from '../../shared/counter';
import { WorkCarousel } from '../../shared/work-carousel';
import { ContactSection } from '../../shared/contact-section';
import { MachineViewer } from './machine-viewer';
import { ContactMenu } from '../../shared/contact-menu';
import { ControllerStrip } from '../../shared/controller-strip';
import { ReviewsSection } from '../../shared/reviews-section';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, Reveal, Spotlight, Counter, WorkCarousel, ContactSection, MachineViewer, ContactMenu, ControllerStrip, ReviewsSection],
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
  // Only photos of interventions we can vouch for (the bench photo does not show Mongi Bey)
  protected readonly photos = WORK_PHOTOS.filter((p) => p.name !== 'work-electronics-bench');
  protected readonly machinePhotos = MACHINE_PHOTOS;
  protected readonly portrait = PORTRAIT;
  protected readonly src = src;
  protected readonly srcset = srcset;
  protected readonly badgeIcons = ['clock', 'zap', 'map-pin'] as const;
  protected readonly stepIcons = ['clipboard', 'stethoscope', 'wrench', 'circle-check'] as const;
}
