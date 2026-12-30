import { ActionFilter } from '@/features/actions/action-filter';

test('routes each action to its own side only', () => {
  const onAppAction = jest.fn();
  const onHostAction = jest.fn();
  const filter = new ActionFilter({ onAppAction, onHostAction });

  filter.route('recenter');
  filter.route('overview');

  expect(onAppAction.mock.calls).toEqual([['recenter']]);
  expect(onHostAction.mock.calls).toEqual([['overview']]);
});
