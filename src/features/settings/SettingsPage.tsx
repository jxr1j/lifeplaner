import { Page } from '../../components/Page';

export default function SettingsPage() {
  return (
    <Page title="Einstellungen">
      <p className="text-zinc-400">Einstellungen folgen in einer der nächsten Etappen.</p>
      <p className="mt-8 text-center text-xs text-zinc-600">Lifeplaner {__APP_VERSION__}</p>
    </Page>
  );
}
