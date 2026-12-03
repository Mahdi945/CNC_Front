import { ChangeDetectionStrategy, Component, ElementRef, Renderer2, effect, inject, input } from '@angular/core';
import {
  ArrowLeft, ArrowRight, Ban, Calendar, CalendarClock, Camera, ChartColumn, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleCheck, CircuitBoard, ClipboardList, Clock, Cog, Copy, Cpu, Download, Drill, ExternalLink, Eye, EyeOff,
  Factory, Flame, Gauge, GraduationCap, HardHat, Inbox, Languages, Layers, LoaderCircle, LocateFixed, Lock, LogOut, Mail, MapPin,
  Menu, MessageCircle, Moon, Navigation, Package, Phone, PlugZap, RefreshCcw, Rotate3d, ScanLine, Search, Settings2, ShieldCheck,
  SlidersHorizontal, Sparkles, Stethoscope, Sun, Trash2, TriangleAlert, Truck, Upload, User, Users, Workflow, Wrench, X,
  Zap, Star, Quote, HeartPulse, Plus, Info, Globe, Smartphone, Monitor, Tablet, TrendingUp, TrendingDown, Building2, MousePointerClick, Filter,
  type IconNode,
} from 'lucide';

// Brand icons (not part of lucide), drawn on the same 24x24 grid with strokes
const Linkedin: IconNode = [
  ['rect', { x: '2', y: '2', width: '20', height: '20', rx: '4' }],
  ['path', { d: 'M7 10v7' }],
  ['path', { d: 'M7 7v.01' }],
  ['path', { d: 'M11 17v-7' }],
  ['path', { d: 'M11 13a3 3 0 0 1 6 0v4' }],
];
const Facebook: IconNode = [['path', { d: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z' }]];
const Whatsapp: IconNode = [
  ['path', { d: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z' }],
  ['path', { d: 'M9.2 8.4c-.4 2.9 3.5 6.8 6.4 6.4l.6-1.6-1.8-.9-.9.9c-1.2-.4-2.1-1.3-2.5-2.5l.9-.9-.9-1.8z' }],
];

// Machine pictograms
const Lathe: IconNode = [
  ['rect', { x: '2', y: '6', width: '5', height: '10', rx: '1' }],
  ['path', { d: 'M7 9h9v4H7' }],
  ['path', { d: 'M16 11h3' }],
  ['path', { d: 'M19 8v6' }],
  ['path', { d: 'M2 19h20' }],
];
const Router3: IconNode = [
  ['path', { d: 'M3 19h18' }],
  ['rect', { x: '4', y: '14', width: '16', height: '5', rx: '1' }],
  ['path', { d: 'M5 14V5h14v9' }],
  ['path', { d: 'M5 5h14' }],
  ['rect', { x: '10', y: '5', width: '4', height: '5' }],
  ['path', { d: 'M12 10v2' }],
];
const Press: IconNode = [
  ['path', { d: 'M4 21h16' }],
  ['path', { d: 'M6 21V3h12v18' }],
  ['path', { d: 'M9 7h6v4H9z' }],
  ['path', { d: 'M12 11v3' }],
  ['path', { d: 'M9 17h6' }],
];

const ICONS = {
  'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, ban: Ban, calendar: Calendar, 'calendar-clock': CalendarClock,
  camera: Camera, chart: ChartColumn, check: Check, 'chevron-down': ChevronDown, 'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight, 'circle-check': CircleCheck, circuit: CircuitBoard, clipboard: ClipboardList,
  clock: Clock, cog: Cog, copy: Copy, cpu: Cpu, download: Download, drill: Drill, external: ExternalLink, eye: Eye, 'eye-off': EyeOff,
  factory: Factory, flame: Flame, gauge: Gauge, graduation: GraduationCap, 'hard-hat': HardHat, inbox: Inbox,
  info: Info, plus: Plus, languages: Languages, layers: Layers, loader: LoaderCircle, locate: LocateFixed, lock: Lock, logout: LogOut, mail: Mail, 'map-pin': MapPin,
  menu: Menu, message: MessageCircle, moon: Moon, navigation: Navigation, package: Package, phone: Phone, plug: PlugZap, refresh: RefreshCcw,
  rotate3d: Rotate3d, scan: ScanLine, search: Search, settings: Settings2, shield: ShieldCheck, sliders: SlidersHorizontal,
  sparkles: Sparkles, stethoscope: Stethoscope, sun: Sun, trash: Trash2, alert: TriangleAlert, truck: Truck,
  upload: Upload, user: User, users: Users, workflow: Workflow, wrench: Wrench, x: X, zap: Zap,
  linkedin: Linkedin, facebook: Facebook, whatsapp: Whatsapp, lathe: Lathe, router: Router3, press: Press,
  star: Star, quote: Quote, medical: HeartPulse, globe: Globe, phone2: Smartphone, monitor: Monitor, tablet: Tablet,
  'trend-up': TrendingUp, 'trend-down': TrendingDown, building: Building2, click: MousePointerClick, filter: Filter,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

const SVG_NS = 'http://www.w3.org/2000/svg';

/** <app-icon name="wrench" /> — inline SVG icon that follows the text colour. */
@Component({
  selector: 'app-icon',
  template: '',
  host: { 'aria-hidden': 'true', class: 'icon' },
  styles: `
    :host { display: inline-flex; width: var(--icon-size, 1.25em); height: var(--icon-size, 1.25em); flex: none; }
    :host ::ng-deep svg { width: 100%; height: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly stroke = input(1.75);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly r = inject(Renderer2);

  constructor() {
    effect(() => {
      const el = this.host.nativeElement;
      for (const child of Array.from(el.childNodes)) this.r.removeChild(el, child);
      const svg = this.r.createElement('svg', SVG_NS);
      const attrs: Record<string, string> = {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': String(this.stroke()),
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', focusable: 'false',
      };
      for (const [k, v] of Object.entries(attrs)) this.r.setAttribute(svg, k, v);
      for (const [tag, a] of ICONS[this.name()]) {
        const node = this.r.createElement(tag, SVG_NS);
        for (const [k, v] of Object.entries(a)) this.r.setAttribute(node, k, String(v));
        this.r.appendChild(svg, node);
      }
      this.r.appendChild(el, svg);
    });
  }
}
