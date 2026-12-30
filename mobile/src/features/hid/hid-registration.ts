import { requestBluetoothPermissions } from '@/features/hid/bluetooth-permissions';
import { hidProblemOf, type HidProblem } from '@/features/hid/hid-problem';

type RegistrationModule = {
  isSupported(): boolean;
  start(): Promise<void>;
  stop(): void;
};

// closed: close() was called before the registration finished
type OpenResult = 'ready' | 'closed' | HidProblem;

// Registers the phone as a mouse while the screen is open. Native start and
// stop run one after another, so a slow start is always followed by its stop.
export class HidRegistration {
  private visit = 0;
  private lastStep: Promise<void> = Promise.resolve();

  constructor(private readonly module: RegistrationModule | null) {}

  async open(): Promise<OpenResult> {
    const visit = ++this.visit;
    const result = await this.register(visit);
    return visit === this.visit ? result : 'closed';
  }

  close(): void {
    this.visit++;
    void this.runNext(() => this.module?.stop());
  }

  private async register(visit: number): Promise<OpenResult> {
    const { module } = this;
    if (!module?.isSupported()) return 'unsupported';
    try {
      if (!(await requestBluetoothPermissions())) return 'permissionDenied';
      await this.runNext(() => {
        if (visit === this.visit) return module.start();
      });
      return 'ready';
    } catch (error) {
      return hidProblemOf(error) ?? 'closed';
    }
  }

  private runNext(step: () => Promise<void> | void): Promise<void> {
    const done = this.lastStep.then(step);
    this.lastStep = done.catch(() => {});
    return done;
  }
}
