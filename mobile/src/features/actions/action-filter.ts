import type { Action, AppAction, HostAction } from '@/features/actions/types';

type ActionOutputs = {
  onAppAction: (action: AppAction) => void;
  onHostAction: (action: HostAction) => void;
};

export class ActionFilter {
  constructor(private readonly outputs: ActionOutputs) {}

  route(action: Action): void {
    throw new Error('Not implemented');
  }
}
