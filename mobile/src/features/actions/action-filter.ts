import type { Action, AppAction, HostAction } from '@/features/actions/types';

type ActionOutputs = {
  onAppAction: (action: AppAction) => void;
  onHostAction: (action: HostAction) => void;
};

// a Record, so a new AppAction does not compile until it is added here
const appActions: Record<AppAction, true> = { recenter: true };

function isAppAction(action: Action): action is AppAction {
  return action in appActions;
}

export class ActionFilter {
  constructor(private readonly outputs: ActionOutputs) {}

  route(action: Action): void {
    if (isAppAction(action)) this.outputs.onAppAction(action);
    else this.outputs.onHostAction(action);
  }
}
