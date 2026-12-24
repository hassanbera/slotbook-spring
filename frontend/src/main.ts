import { MatButtonModule } from "@angular/material/button";
import { MatInputModule } from "@angular/material/input";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import {
  Component,
  Directive,
  ElementRef,
  afterNextRender,
  signal,
  computed,
  inject,
  input,
  provideZonelessChangeDetection,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
} from "@angular/common/http";
import { firstValueFrom } from "rxjs";
interface Entity {
  id: string;
  createdAt: string;
}
class Api {
  private http = inject(HttpClient);
  async get<T>(path: string): Promise<T> {
    return (await firstValueFrom(this.http.get<{ data: T }>("/api/" + path)))
      .data;
  }
  async send<T>(method: string, path: string, body: unknown = {}): Promise<T> {
    return (
      await firstValueFrom(
        this.http.request<{ data: T }>(method, "/api/" + path, { body }),
      )
    ).data;
  }
}
interface Employee extends Entity {
  name: string;
  title: string;
  color: string;
}
interface Appointment extends Entity {
  employeeId: string;
  title: string;
  clientName: string;
  clientEmail: string;
  note: string;
  startAt: string;
  endAt: string;
  status: string;
  version: number;
}
interface Placed {
  event: Appointment;
  lane: number;
  total: number;
}
const HOUR = 64;
const WORK_START = 8;
const WORK_END = 20;
const statusLabels: Record<string, string> = {
  SCHEDULED: "Planlandı",
  COMPLETED: "Tamamlandı",
  CANCELLED: "İptal edildi",
};
const palette = [
  { value: "#4f78e0", label: "Mavi" },
  { value: "#3d9a7c", label: "Yeşil" },
  { value: "#d08a2e", label: "Turuncu" },
  { value: "#c2607f", label: "Pembe" },
  { value: "#8b6fd0", label: "Mor" },
];
const icons = {
  calendar:
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01",
  "chevron-left": "m15 18-6-6 6-6",
  "chevron-right": "m9 18 6-6-6-6",
  plus: "M5 12h14M12 5v14",
  search: "M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM21 21l-4.3-4.3",
  refresh:
    "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5",
  close: "M18 6 6 18M6 6l12 12",
  check: "M20 6 9 17l-5-5",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7",
  note: "M15 12H3M17 18H3M21 6H3",
  warning:
    "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01",
  error: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 8v4M12 16h.01",
};
@Component({
  selector: "app-icon",
  standalone: true,
  host: { class: "icon" },
  template: `<svg
    [attr.width]="size()"
    [attr.height]="size()"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path [attr.d]="paths[name()]" />
  </svg>`,
})
class IconComponent {
  name = input.required<keyof typeof icons>();
  size = input(18);
  paths = icons;
}
@Directive({ selector: "dialog[modal]", standalone: true })
class ModalDirective {
  constructor() {
    const dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef);
    afterNextRender(() => dialog.nativeElement.showModal());
  }
}
@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatProgressBarModule,
    IconComponent,
    ModalDirective,
  ],
  templateUrl: "./app.html",
})
class AppComponent {
  error = signal("");
  notice = signal("");
  busy = signal(false);
  panel = signal("");
  query = signal("");
  api = new Api();
  async run(fn: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    this.notice.set("");
    try {
      await fn();
    } catch (e) {
      this.error.set(
        e instanceof HttpErrorResponse
          ? e.error?.error ||
              "Sunucuya ulaşılamadı. API bağlantısını kontrol edin."
          : e instanceof Error
            ? e.message
            : "İşlem tamamlanamadı.",
      );
    } finally {
      this.busy.set(false);
    }
  }
  close() {
    if (this.busy()) return;
    this.panel.set("");
    this.error.set("");
  }
  backdrop(event: Event, dialog: HTMLDialogElement) {
    if (event.target === dialog) this.close();
  }
  time(d: string) {
    return new Date(d).toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  hourHeight = HOUR;
  statusLabels = statusLabels;
  palette = palette;
  zone = "Cihaz saati · UTC" + this.offset();
  employees = signal<Employee[]>([]);
  appointments = signal<Appointment[]>([]);
  anchor = signal(this.monday(new Date()));
  selected = signal(this.startOfDay(new Date()));
  now = signal(new Date());
  employeeFilter = signal("");
  statusFilter = signal("");
  editing: Appointment | null = null;
  detail: Appointment | null = null;
  employee = { name: "", title: "", color: palette[0].value };
  form = {
    title: "",
    clientName: "",
    clientEmail: "",
    note: "",
    employeeId: "",
    startAt: "",
    endAt: "",
  };
  days = computed(() =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(this.anchor());
      d.setDate(d.getDate() + i);
      return d;
    }),
  );
  inWeek = computed(() =>
    this.appointments().filter(
      (a) => !this.employeeFilter() || a.employeeId === this.employeeFilter(),
    ),
  );
  visible = computed(() =>
    this.inWeek().filter(
      (a) =>
        (!this.statusFilter() || a.status === this.statusFilter()) &&
        (a.title + " " + a.clientName + " " + this.employeeName(a.employeeId))
          .toLocaleLowerCase("tr")
          .includes(this.query().toLocaleLowerCase("tr")),
    ),
  );
  hours = computed(() => {
    let first = WORK_START;
    let last = WORK_END;
    for (const a of this.appointments()) {
      const start = new Date(a.startAt);
      const end = new Date(a.endAt);
      first = Math.min(first, start.getHours());
      last = Math.max(
        last,
        end.toDateString() === start.toDateString()
          ? end.getHours() + (end.getMinutes() ? 1 : 0)
          : 24,
      );
    }
    return { first, last };
  });
  hourLabels = computed(() => {
    const { first, last } = this.hours();
    return Array.from(
      { length: last - first + 1 },
      (_, i) => String(first + i).padStart(2, "0") + ":00",
    );
  });
  slots = computed(() => {
    const { first, last } = this.hours();
    return Array.from({ length: (last - first) * 2 }, (_, i) => {
      const hour = first + Math.floor(i / 2);
      return {
        hour,
        minute: i % 2 ? 30 : 0,
        clock: String(hour).padStart(2, "0") + ":" + (i % 2 ? "30" : "00"),
        off: hour < WORK_START || hour >= WORK_END,
      };
    });
  });
  columns = computed(() =>
    this.days().map((day) => {
      const events = this.onDay(day);
      return {
        day,
        events: this.layout(events),
        count: events.filter((a) => a.status !== "CANCELLED").length,
      };
    }),
  );
  daily = computed(() => this.onDay(this.selected()));
  dailyActive = computed(
    () => this.daily().filter((a) => a.status !== "CANCELLED").length,
  );
  summary = computed(() => {
    const all = this.inWeek();
    if (this.query() || this.statusFilter())
      return this.visible().length + " / " + all.length + " randevu";
    const active = all.filter((a) => a.status !== "CANCELLED").length;
    return (
      active +
      " randevu" +
      (all.length > active ? " · " + (all.length - active) + " iptal" : "")
    );
  });
  calendarNote = computed(() => {
    if (this.busy()) return null;
    if (!this.employees().length)
      return {
        text: "Henüz çalışan yok. Randevu planlamak için önce bir çalışan ekle.",
        action: "Çalışan ekle",
        run: () => this.newEmployee(),
      };
    if (!this.appointments().length)
      return {
        text: "Bu hafta randevu yok. Eklemek için boş bir saate tıkla.",
      };
    if (!this.visible().length)
      return {
        text: "Süzgece uyan randevu yok.",
        action: "Süzgeci temizle",
        run: () => this.clearFilters(),
      };
    return null;
  });
  nowTop = computed(() => {
    const now = this.now();
    const { first, last } = this.hours();
    const minutes = now.getHours() * 60 + now.getMinutes();
    return this.days().some((d) => this.sameDay(d, now)) &&
      minutes >= first * 60 &&
      minutes <= last * 60
      ? ((minutes - first * 60) / 60) * HOUR
      : null;
  });
  constructor() {
    void this.run(() => this.load());
    setInterval(() => this.now.set(new Date()), 60000);
  }
  offset() {
    const minutes = -new Date().getTimezoneOffset();
    const hours = Math.trunc(minutes / 60);
    const rest = Math.abs(minutes % 60);
    return (
      (minutes < 0 ? "-" : "+") +
      Math.abs(hours) +
      (rest ? ":" + String(rest).padStart(2, "0") : "")
    );
  }
  startOfDay(d: Date | string) {
    d = new Date(d);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  monday(d: Date) {
    d = this.startOfDay(d);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  sameDay(a: Date, b: Date) {
    return a.toDateString() === b.toDateString();
  }
  local(d: Date) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  }
  async load() {
    this.employees.set(await this.api.get<Employee[]>("employees"));
    const from = this.anchor().toISOString();
    const end = new Date(this.anchor());
    end.setDate(end.getDate() + 7);
    this.appointments.set(
      await this.api.get<Appointment[]>(
        "appointments?from=" +
          encodeURIComponent(from) +
          "&to=" +
          encodeURIComponent(end.toISOString()),
      ),
    );
  }
  reload() {
    void this.run(() => this.load());
  }
  show(monday: Date) {
    const today = this.startOfDay(new Date());
    this.anchor.set(monday);
    this.selected.set(
      this.sameDay(this.monday(today), monday) ? today : monday,
    );
    this.reload();
  }
  week(n: number) {
    const d = new Date(this.anchor());
    d.setDate(d.getDate() + n * 7);
    this.show(d);
  }
  today() {
    this.show(this.monday(new Date()));
  }
  clearFilters() {
    this.query.set("");
    this.statusFilter.set("");
    this.employeeFilter.set("");
  }
  onDay(d: Date) {
    return this.visible().filter((a) => this.sameDay(new Date(a.startAt), d));
  }
  // Appointments that overlap share the column width: each takes the first
  // lane that is free at its start, and a run of overlapping ones is split
  // into as many lanes as it needed.
  layout(events: Appointment[]): Placed[] {
    const sorted = [...events].sort(
      (a, b) =>
        a.startAt.localeCompare(b.startAt) ||
        b.endAt.localeCompare(a.endAt) ||
        a.id.localeCompare(b.id),
    );
    const groups: Appointment[][] = [];
    let groupEnd = 0;
    for (const event of sorted) {
      const start = new Date(event.startAt).getTime();
      const end = new Date(event.endAt).getTime();
      if (!groups.length || start >= groupEnd) {
        groups.push([event]);
        groupEnd = end;
      } else {
        groups[groups.length - 1].push(event);
        groupEnd = Math.max(groupEnd, end);
      }
    }
    return groups.flatMap((group) => {
      const lanes: number[] = [];
      const placed = group.map((event) => {
        const start = new Date(event.startAt).getTime();
        let lane = lanes.findIndex((end) => end <= start);
        if (lane === -1) lane = lanes.length;
        lanes[lane] = new Date(event.endAt).getTime();
        return { event, lane };
      });
      return placed.map((item) => ({ ...item, total: lanes.length }));
    });
  }
  length(a: Appointment) {
    return Math.round(
      (new Date(a.endAt).getTime() - new Date(a.startAt).getTime()) / 60000,
    );
  }
  top(a: Appointment) {
    const start = new Date(a.startAt);
    return (
      ((start.getHours() * 60 + start.getMinutes() - this.hours().first * 60) /
        60) *
        HOUR +
      1
    );
  }
  height(a: Appointment) {
    const start = new Date(a.startAt);
    const untilGridEnd =
      this.hours().last * 60 - (start.getHours() * 60 + start.getMinutes());
    return Math.max(
      20,
      (Math.min(this.length(a), untilGridEnd) / 60) * HOUR - 2,
    );
  }
  isToday(d: Date) {
    return this.sameDay(d, new Date());
  }
  isSelected(d: Date) {
    return this.sameDay(d, this.selected());
  }
  label(d: Date, options: Intl.DateTimeFormatOptions) {
    return d.toLocaleDateString("tr-TR", options);
  }
  weekLabel() {
    return (
      this.label(this.days()[0], { day: "numeric", month: "short" }) +
      " – " +
      this.label(this.days()[6], {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
  }
  employeeOf(id: string) {
    return this.employees().find((e) => e.id === id);
  }
  employeeName(id: string) {
    return this.employeeOf(id)?.name || "";
  }
  color(id: string) {
    return this.employeeOf(id)?.color || palette[0].value;
  }
  describe(a: Appointment) {
    return [
      a.title,
      a.clientName,
      this.employeeName(a.employeeId),
      this.time(a.startAt) + "–" + this.time(a.endAt),
      statusLabels[a.status],
    ].join(" · ");
  }
  // The API reports an overlap without naming it, so the form looks it up in
  // the loaded week to tell which appointment holds the slot.
  clash() {
    const start = new Date(this.form.startAt).getTime();
    const end = new Date(this.form.endAt).getTime();
    return this.appointments().find(
      (a) =>
        a.status !== "CANCELLED" &&
        a.id !== this.editing?.id &&
        a.employeeId === this.form.employeeId &&
        new Date(a.startAt).getTime() < end &&
        new Date(a.endAt).getTime() > start,
    );
  }
  newEmployee() {
    this.error.set("");
    this.panel.set("employee");
  }
  newAppointment(d?: Date, hour = 10, minute = 0) {
    this.editing = null;
    const start = new Date(d || this.selected());
    start.setHours(hour, minute, 0, 0);
    this.form = {
      title: "",
      clientName: "",
      clientEmail: "",
      note: "",
      employeeId: this.employeeFilter() || this.employees()[0]?.id || "",
      startAt: this.local(start),
      endAt: this.local(new Date(start.getTime() + 3600000)),
    };
    this.error.set("");
    this.panel.set("appointment");
  }
  open(a: Appointment) {
    this.detail = a;
    this.error.set("");
    this.panel.set("detail");
  }
  edit(a: Appointment) {
    this.editing = a;
    this.form = {
      title: a.title,
      clientName: a.clientName,
      clientEmail: a.clientEmail,
      note: a.note,
      employeeId: a.employeeId,
      startAt: this.local(new Date(a.startAt)),
      endAt: this.local(new Date(a.endAt)),
    };
    this.error.set("");
    this.panel.set("appointment");
  }
  saveEmployee() {
    void this.run(async () => {
      await this.api.send("POST", "employees", this.employee);
      await this.load();
      this.panel.set("");
      this.employee = { ...this.employee, name: "", title: "" };
    });
  }
  save() {
    void this.run(async () => {
      const data = {
        ...this.form,
        startAt: new Date(this.form.startAt).toISOString(),
        endAt: new Date(this.form.endAt).toISOString(),
        ...(this.editing ? { version: this.editing.version } : {}),
      };
      await this.api.send(
        this.editing ? "PUT" : "POST",
        this.editing ? "appointments/" + this.editing.id : "appointments",
        data,
      );
      await this.load();
      this.panel.set("");
      this.notice.set("Randevu kaydedildi.");
    });
  }
  status(value: string) {
    const target = this.detail;
    if (!target) return;
    if (value === "CANCELLED" && !confirm("Bu randevu iptal edilsin mi?"))
      return;
    void this.run(async () => {
      await this.api.send("PATCH", "appointments/" + target.id + "/status", {
        status: value,
        version: target.version,
      });
      await this.load();
      this.panel.set("");
    });
  }
}
bootstrapApplication(AppComponent, {
  providers: [provideHttpClient(), provideZonelessChangeDetection()],
}).catch(console.error);
