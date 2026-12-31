import { ShortcutResolver } from '@/features/actions/shortcut-resolver';

test('resolves for the selected OS, null without one', () => {
  const resolver = new ShortcutResolver();
  expect(resolver.resolve('switchApp')).toBeNull();

  resolver.setHostOs('macos');
  expect(resolver.resolve('switchApp')).toEqual({
    modifiers: ['meta'],
    key: 'tab',
  });

  resolver.setHostOs('windows');
  expect(resolver.resolve('switchApp')).toEqual({
    modifiers: ['alt'],
    key: 'tab',
  });

  resolver.setHostOs(null);
  expect(resolver.resolve('switchApp')).toBeNull();
});
